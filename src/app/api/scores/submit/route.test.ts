import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

let mockUser: {
  id: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
} | null = null;

let mockSupabaseConfigured = true;
const mockRpc = vi.fn();
const mockMaybeSingle = vi.fn();
const mockInsert = vi.fn();

vi.mock("@/lib/server/authUser", () => ({
  getAuthenticatedUserFromRequest: vi.fn(async () => mockUser),
  isMissingRelationError: () => false,
}));

vi.mock("@/lib/supabase/server", () => ({
  isSupabaseConfigured: () => mockSupabaseConfigured,
  getSupabaseServerClient: () => ({
    from: (table: string) => {
      if (table === "score_submission_events") {
        return { insert: mockInsert };
      }
      return {
        select: () => ({
          eq: () => ({ maybeSingle: mockMaybeSingle }),
        }),
      };
    },
    rpc: mockRpc,
  }),
}));

import { POST as submitScore } from "./route";
import { issueSessionToken, resetRateLimiterForTesting } from "@/lib/server/scoreSecurity";

function makeReq(body: unknown, auth = "Bearer valid-token-1234567890"): NextRequest {
  return new NextRequest("http://localhost:3000/api/scores/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: auth } : {}),
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/scores/submit — Fail-Closed Security, Validation, Idempotency & Rate Limit", () => {
  const originalServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabaseConfigured = true;
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key-0123456789abcdef";
    mockUser = {
      id: "user-test-1",
      username: "faris",
      displayName: "Faris",
      avatarUrl: "preset:grid",
    };
    mockMaybeSingle.mockResolvedValue({ data: { total_xp: 40 }, error: null });
    mockInsert.mockResolvedValue({ error: null });
    resetRateLimiterForTesting();
  });

  afterEach(() => {
    if (originalServiceKey === undefined) {
      delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    } else {
      process.env.SUPABASE_SERVICE_ROLE_KEY = originalServiceKey;
    }
  });

  it("rejects unauthenticated requests with 401", async () => {
    mockUser = null;
    const res = await submitScore(
      makeReq(
        {
          gameSlug: "2048",
          score: 128,
          durationSeconds: 30,
          sessionId: "sess-unauth-1",
          idempotencyKey: "2048:sess-unauth-1",
        },
        ""
      )
    );
    expect(res.status).toBe(401);
  });

  it("rejects malformed Zod payloads with 400", async () => {
    const res = await submitScore(
      makeReq({
        gameSlug: "2048",
        score: -50,
        durationSeconds: 30,
        sessionId: "sess-bad-1",
        idempotencyKey: "2048:sess-bad-1",
      })
    );
    expect(res.status).toBe(400);
  });

  it("rejects game-specific impossible scores with 422", async () => {
    const res = await submitScore(
      makeReq({
        gameSlug: "canvas-breakout",
        score: 990,
        durationSeconds: 60,
        sessionId: "sess-cheat-1",
        idempotencyKey: "canvas-breakout:sess-cheat-1",
      })
    );
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.status).toBe("rejected");
  });

  it("rejects forged or mismatched-user sessionToken with 403", async () => {
    const otherUserToken = issueSessionToken("other-user-999", "2048");
    const res = await submitScore(
      makeReq({
        gameSlug: "2048",
        score: 128,
        durationSeconds: 2,
        sessionId: otherUserToken.sessionId,
        idempotencyKey: `2048:${otherUserToken.sessionId}`,
        sessionToken: otherUserToken.sessionToken,
      })
    );
    expect(res.status).toBe(403);
  });

  it("fails closed with 503 when authoritative service_role persistence is unavailable", async () => {
    process.env.SUPABASE_SERVICE_ROLE_KEY = "your-service-role-secret-placeholder";
    const res = await submitScore(
      makeReq({
        gameSlug: "retro-snake",
        score: 120,
        durationSeconds: 45,
        sessionId: "snake-sess-no-sr",
        idempotencyKey: "retro-snake:snake-sess-no-sr",
      })
    );
    expect(res.status).toBe(503);
    const json = await res.json();
    expect(json.ok).toBe(false);
    expect(json.status).toBe("service_unavailable");
    expect(json.xpAwarded).toBe(0);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("persists via service_role RPC, evaluates progression, and handles duplicate idempotency cleanly", async () => {
    mockRpc
      .mockResolvedValueOnce({
        data: {
          status: "accepted_unverified",
          score_id: "score-uuid-1",
          xp_awarded: 15,
          total_xp: 55,
          total_points: 120,
          is_new_best: true,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: {
          level: 2,
          leveled_up: true,
          unlocked_achievements: ["first-game"],
        },
        error: null,
      });

    const res1 = await submitScore(
      makeReq({
        gameSlug: "retro-snake",
        score: 120,
        durationSeconds: 45,
        sessionId: "snake-sess-001",
        idempotencyKey: "retro-snake:snake-sess-001",
      })
    );
    expect(res1.status).toBe(200);
    const json1 = await res1.json();
    expect(json1.ok).toBe(true);
    expect(json1.status).toBe("accepted_unverified");
    expect(json1.verificationStatus).toBe("unverified");
    expect(json1.xpAwarded).toBe(15);
    expect(json1.level).toBe(2);
    expect(json1.leveledUp).toBe(true);
    expect(json1.unlockedAchievements).toEqual(["first-game"]);

    // Duplicate idempotencyKey returns duplicate with 0 XP and skips progression re-evaluation
    resetRateLimiterForTesting();
    mockRpc.mockResolvedValueOnce({
      data: {
        status: "duplicate",
        xp_awarded: 0,
        total_xp: 55,
        total_points: 120,
        is_new_best: false,
      },
      error: null,
    });

    const res2 = await submitScore(
      makeReq({
        gameSlug: "retro-snake",
        score: 120,
        durationSeconds: 45,
        sessionId: "snake-sess-001",
        idempotencyKey: "retro-snake:snake-sess-001",
      })
    );
    expect(res2.status).toBe(200);
    const json2 = await res2.json();
    expect(json2.status).toBe("duplicate");
    expect(json2.xpAwarded).toBe(0);
  });

  it("enforces rate limiting with 429 on rapid burst submissions", async () => {
    mockRpc
      .mockResolvedValueOnce({
        data: {
          status: "accepted_unverified",
          score_id: "score-uuid-2",
          xp_awarded: 10,
          total_xp: 50,
          total_points: 60,
          is_new_best: true,
        },
        error: null,
      })
      .mockResolvedValueOnce({
        data: { level: 2, leveled_up: false, unlocked_achievements: [] },
        error: null,
      });

    const first = await submitScore(
      makeReq({
        gameSlug: "chromium-dino",
        score: 60,
        durationSeconds: 20,
        sessionId: "dino-sess-1",
        idempotencyKey: "chromium-dino:dino-sess-1",
      })
    );
    expect(first.status).toBe(200);

    const burst = await submitScore(
      makeReq({
        gameSlug: "chromium-dino",
        score: 80,
        durationSeconds: 20,
        sessionId: "dino-sess-2",
        idempotencyKey: "chromium-dino:dino-sess-2",
      })
    );
    expect(burst.status).toBe(429);
  });
});
