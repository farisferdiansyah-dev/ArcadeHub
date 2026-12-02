import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  calculateServerXp,
  computePlayerTier,
  GAME_VALIDATION_RULES,
  resolveVerificationStatus,
  scoreSubmissionSchema,
  validateGameSpecificScore,
} from "./competitive";
import {
  checkSubmissionRateLimit,
  issueSessionToken,
  resetRateLimiterForTesting,
  verifySessionToken,
} from "./server/scoreSecurity";
import {
  getLocalGameLeaderboard,
  getLocalGlobalLeaderboard,
  getLocalPlayerSummary,
  resetLocalCompetitiveStoreForTesting,
  submitLocalCompetitiveScore,
  upsertLocalCompetitiveProfile,
} from "./server/competitiveStore";

describe("Phase 1 Competitive Foundation — Core Logic, Security & Concurrency", () => {
  beforeEach(() => {
    resetRateLimiterForTesting();
    resetLocalCompetitiveStoreForTesting();
  });

  it("validates game-specific rules for all 4 games and rejects impossible/malformed scores", () => {
    // Valid scores
    expect(validateGameSpecificScore("2048", 2048, 90).valid).toBe(true);
    expect(validateGameSpecificScore("canvas-breakout", 240, 35).valid).toBe(true);
    expect(validateGameSpecificScore("chromium-dino", 350, 45).valid).toBe(true);
    expect(validateGameSpecificScore("retro-snake", 400, 50).valid).toBe(true);

    // Invalid step multiples
    expect(validateGameSpecificScore("2048", 13, 30).valid).toBe(false);
    expect(validateGameSpecificScore("canvas-breakout", 15, 30).valid).toBe(false);
    expect(validateGameSpecificScore("chromium-dino", 25, 30).valid).toBe(false);
    expect(validateGameSpecificScore("retro-snake", 11, 30).valid).toBe(false);

    // Out-of-bounds max score
    expect(validateGameSpecificScore("canvas-breakout", 250, 120).valid).toBe(false);
    expect(validateGameSpecificScore("retro-snake", 4010, 500).valid).toBe(false);

    // Impossible score-per-second rate
    expect(validateGameSpecificScore("chromium-dino", 5000, 5).valid).toBe(false);

    // Unknown game slug
    expect(validateGameSpecificScore("unknown-game", 100, 30).valid).toBe(false);
  });

  it("rejects malformed payloads via Zod schema", () => {
    expect(
      scoreSubmissionSchema.safeParse({
        gameSlug: "2048",
        score: -10,
        durationSeconds: 30,
        sessionId: "sess-12345678",
        idempotencyKey: "key-12345678",
      }).success
    ).toBe(false);

    expect(
      scoreSubmissionSchema.safeParse({
        gameSlug: "2048",
        score: 12.5,
        durationSeconds: 30,
        sessionId: "sess-12345678",
        idempotencyKey: "key-12345678",
      }).success
    ).toBe(false);

    expect(
      scoreSubmissionSchema.safeParse({
        gameSlug: "2048",
        score: 128,
        durationSeconds: 0,
        sessionId: "short",
        idempotencyKey: "short",
      }).success
    ).toBe(false);
  });

  it("classifies iframe scores honestly as unverified and never awards competitive score XP for them", () => {
    const rule = GAME_VALIDATION_RULES["2048"];
    const status = resolveVerificationStatus(rule, "iframe_postmessage");
    expect(status).toBe("unverified");

    // Even if a client claims server_authoritative for an iframe game, server refuses 'verified'
    expect(resolveVerificationStatus(rule, "server_authoritative")).toBe("unverified");

    // Short session (<10s) earns 0 XP (anti-farming)
    expect(
      calculateServerXp({ score: 1000, durationSeconds: 5, verificationStatus: "unverified" })
        .xpAwarded
    ).toBe(0);

    // Unverified high score earns ONLY capped activity XP (same as score 0 for same duration)
    const lowScoreXp = calculateServerXp({
      score: 0,
      durationSeconds: 70,
      verificationStatus: "unverified",
    });
    const hugeScoreXp = calculateServerXp({
      score: 100_000,
      durationSeconds: 70,
      verificationStatus: "unverified",
    });
    expect(lowScoreXp.xpAwarded).toBe(20);
    expect(hugeScoreXp.xpAwarded).toBe(20);
    expect(hugeScoreXp.reason).toBe("activity_session");

    // Verified scores earn activity + bounded competitive score bonus
    const verifiedXp = calculateServerXp({
      score: 1600,
      durationSeconds: 70,
      verificationStatus: "verified",
    });
    expect(verifiedXp.xpAwarded).toBeGreaterThan(lowScoreXp.xpAwarded);
    expect(verifiedXp.reason).toBe("verified_score_bonus");
  });

  it("computes player tiers and progression percentages accurately", () => {
    expect(computePlayerTier(0).id).toBe("rookie");
    expect(computePlayerTier(100).id).toBe("bronze");
    expect(computePlayerTier(300).id).toBe("silver");
    expect(computePlayerTier(700).id).toBe("gold");
    expect(computePlayerTier(1500).id).toBe("platinum");
    expect(computePlayerTier(3000).id).toBe("diamond");
    expect(computePlayerTier(6000).id).toBe("master");
    expect(computePlayerTier(15000)).toMatchObject({
      id: "grandmaster",
      progressPercent: 100,
      xpToNextTier: 0,
    });
  });

  it("signs and verifies HMAC session tokens, rejecting tampering, wrong user, wrong game, and inflated duration", () => {
    const issued = issueSessionToken("user-1", "2048");
    expect(verifySessionToken(issued.sessionToken, "user-1", "2048", 1).valid).toBe(true);
    expect(verifySessionToken(issued.sessionToken, "user-2", "2048", 1).valid).toBe(false);
    expect(verifySessionToken(issued.sessionToken, "user-1", "retro-snake", 1).valid).toBe(false);
    expect(verifySessionToken(issued.sessionToken + "tamper", "user-1", "2048", 1).valid).toBe(false);
    expect(verifySessionToken(issued.sessionToken, "user-1", "2048", 600).valid).toBe(false);
  });

  it("enforces per-game cooldown and sliding-window rate limits", () => {
    const t0 = 1_700_000_000_000;
    expect(checkSubmissionRateLimit("u1", "2048", t0).allowed).toBe(true);
    // Immediate retry within 3s cooldown blocked
    expect(checkSubmissionRateLimit("u1", "2048", t0 + 500).allowed).toBe(false);
    // Different game allowed immediately
    expect(checkSubmissionRateLimit("u1", "retro-snake", t0 + 500).allowed).toBe(true);

    // Exhaust 15 submissions in 5 minutes
    let t = t0 + 5000;
    for (let i = 0; i < 13; i++) {
      expect(checkSubmissionRateLimit("u1", "2048", t).allowed).toBe(true);
      t += 4000;
    }
    // 16th submission within 5 min window must be blocked
    expect(checkSubmissionRateLimit("u1", "2048", t).allowed).toBe(false);
  });

  it("prevents duplicate XP and score inflation under concurrent submissions with identical idempotencyKey", async () => {
    const payload = {
      userId: "user-concurrent",
      username: "player_c",
      displayName: "Player C",
      gameId: GAME_VALIDATION_RULES["2048"].gameId,
      gameSlug: "2048",
      score: 512,
      durationSeconds: 60,
      verificationStatus: "unverified" as const,
      submissionSource: "iframe_postmessage" as const,
      idempotencyKey: "2048:concurrent-session-001",
      sessionId: "concurrent-session-001",
      xpAwarded: 15,
      xpReason: "activity_session" as const,
    };

    const results = await Promise.all([
      Promise.resolve(submitLocalCompetitiveScore(payload)),
      Promise.resolve(submitLocalCompetitiveScore(payload)),
      Promise.resolve(submitLocalCompetitiveScore(payload)),
    ]);

    const accepted = results.filter((r) => r.status === "accepted_unverified");
    const duplicates = results.filter((r) => r.status === "duplicate");
    expect(accepted.length).toBe(1);
    expect(duplicates.length).toBe(2);

    const summary = getLocalPlayerSummary("user-concurrent");
    expect(summary.totalXp).toBe(15);
    expect(summary.gamesPlayed).toBe(1);
    expect(summary.recentXpTransactions.length).toBe(1);
  });

  it("ranks global and per-game leaderboards consistently with tie-breaking and zero-score players", () => {
    // Player with no scores still appears on global leaderboard
    upsertLocalCompetitiveProfile({
      userId: "u-zero",
      username: "pemula0",
      displayName: "Pemula Nol",
      avatarUrl: null,
      joinedAt: "2026-12-01T00:00:00.000Z",
    });

    submitLocalCompetitiveScore({
      userId: "u-a",
      username: "alpha",
      displayName: "Alpha",
      gameId: GAME_VALIDATION_RULES["retro-snake"].gameId,
      gameSlug: "retro-snake",
      score: 200,
      durationSeconds: 40,
      verificationStatus: "unverified",
      submissionSource: "iframe_postmessage",
      idempotencyKey: "snake:a-1",
      sessionId: "a-1",
      xpAwarded: 15,
      xpReason: "activity_session",
    });

    submitLocalCompetitiveScore({
      userId: "u-b",
      username: "beta",
      displayName: "Beta",
      gameId: GAME_VALIDATION_RULES["retro-snake"].gameId,
      gameSlug: "retro-snake",
      score: 200,
      durationSeconds: 40,
      verificationStatus: "unverified",
      submissionSource: "iframe_postmessage",
      idempotencyKey: "snake:b-1",
      sessionId: "b-1",
      xpAwarded: 15,
      xpReason: "activity_session",
    });

    const snakeBoard = getLocalGameLeaderboard("retro-snake");
    expect(snakeBoard.entries.length).toBe(2);
    // Tied scores receive identical DENSE_RANK #1
    expect(snakeBoard.entries[0].gameRank).toBe(1);
    expect(snakeBoard.entries[1].gameRank).toBe(1);

    const globalBoard = getLocalGlobalLeaderboard({ sortBy: "xp" });
    expect(globalBoard.total).toBe(3);
    expect(globalBoard.entries.some((e) => e.userId === "u-zero" && e.totalXp === 0)).toBe(true);
  });

  it("SQL migration enforces RLS, least-privilege grants, server-only RPC, and profile privacy", () => {
    const sqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "20261201000009_competitive_foundation.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");

    // Additive only (never drops existing tables)
    expect(sql).not.toMatch(/DROP\s+TABLE/i);

    // RLS enabled on all 4 competitive tables
    expect(sql).toMatch(/ALTER TABLE public\.player_stats ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.game_scores ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.xp_transactions ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.score_submission_events ENABLE ROW LEVEL SECURITY/i);

    // Direct writes revoked from anon & authenticated
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.game_scores FROM PUBLIC, anon, authenticated/i);
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.player_stats FROM PUBLIC, anon, authenticated/i);
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.xp_transactions FROM PUBLIC, anon, authenticated/i);

    // Server-only RPC restricted strictly to service_role with transaction lock
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.submit_competitive_score[\s\S]+TO service_role/i);
    expect(sql).toMatch(/pg_advisory_xact_lock/i);

    // Least-privilege service_role table grants (no UPDATE/DELETE granted directly)
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.player_stats TO anon, authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.game_scores TO anon, authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.xp_transactions TO authenticated, service_role/i);
    expect(sql).toMatch(/GRANT INSERT ON TABLE public\.score_submission_events TO service_role/i);
    expect(sql).not.toMatch(/GRANT (ALL|UPDATE|DELETE) ON TABLE/i);

    // Corrective migration 20261202000011 enforces identical least-privilege grants
    const fixSqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "20261202000011_grant_service_role_competitive_tables.sql"
    );
    const fixSql = fs.readFileSync(fixSqlPath, "utf8");
    expect(fixSql).toMatch(/GRANT SELECT ON TABLE public\.player_stats TO service_role/i);
    expect(fixSql).toMatch(/GRANT SELECT ON TABLE public\.game_scores TO service_role/i);
    expect(fixSql).toMatch(/GRANT SELECT ON TABLE public\.xp_transactions TO service_role/i);
    expect(fixSql).toMatch(/GRANT SELECT, INSERT ON TABLE public\.score_submission_events TO service_role/i);
    expect(fixSql).not.toMatch(/GRANT (ALL|UPDATE|DELETE) ON TABLE/i);
    expect(fixSql).not.toMatch(/TO\s+(PUBLIC|anon|authenticated)\b/i);

    // Leaderboard views use public_profiles (never exposing email or role)
    expect(sql).toMatch(/FROM public\.public_profiles/i);
    expect(sql).not.toMatch(/auth\.users/i);
  });
});

