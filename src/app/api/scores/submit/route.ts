import { NextRequest, NextResponse } from "next/server";
import {
  calculateServerXp,
  computePlayerTier,
  resolveVerificationStatus,
  scoreSubmissionSchema,
  validateGameSpecificScore,
} from "@/lib/competitive";
import { computePlayerLevel } from "@/lib/progression";
import {
  getAuthenticatedUserFromRequest,
  isMissingRelationError,
} from "@/lib/server/authUser";
import {
  checkSubmissionRateLimit,
  hashClientIp,
  verifySessionToken,
} from "@/lib/server/scoreSecurity";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { ScoreSubmissionResponse } from "@/types";

function hasAuthoritativeServiceRole(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return Boolean(isSupabaseConfigured() && key.length >= 20 && !key.includes("placeholder"));
}

async function logRejectedOrRateLimitedAudit(params: {
  userId: string;
  gameId: string | null;
  idempotencyKey: string;
  score: number;
  durationSeconds: number;
  status: "rejected" | "rate_limited";
  reason: string;
  ipHash: string | null;
}) {
  if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const admin = getSupabaseServerClient(true);
    await admin.from("score_submission_events").insert({
      user_id: params.userId,
      game_id: params.gameId,
      idempotency_key: params.idempotencyKey,
      submitted_score: params.score,
      duration_seconds: params.durationSeconds,
      status: params.status,
      rejection_reason: params.reason,
      client_ip_hash: params.ipHash,
    });
  } catch {
    // Non-fatal if migration not yet applied
  }
}

export async function POST(req: NextRequest) {
  // 1. Require valid Supabase Bearer JWT (never trust client-supplied userId)
  const user = await getAuthenticatedUserFromRequest(req);
  if (!user) {
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "rejected",
        xpAwarded: 0,
        message: "Autentikasi diperlukan untuk mengirim skor.",
      },
      { status: 401 }
    );
  }

  // 2. Parse & validate payload with Zod
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "rejected",
        xpAwarded: 0,
        message: "Format JSON tidak valid.",
      },
      { status: 400 }
    );
  }

  const parsed = scoreSubmissionSchema.safeParse(rawBody);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || "Data skor tidak valid.";
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "rejected",
        xpAwarded: 0,
        message: firstIssue,
      },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const ipHash = hashClientIp(
    req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip")
  );

  // 3. Rate limit check
  const rl = checkSubmissionRateLimit(user.id, input.gameSlug);
  if (!rl.allowed) {
    await logRejectedOrRateLimitedAudit({
      userId: user.id,
      gameId: null,
      idempotencyKey: input.idempotencyKey,
      score: input.score,
      durationSeconds: input.durationSeconds,
      status: "rate_limited",
      reason: rl.reason || "Rate limit exceeded",
      ipHash,
    });
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "rate_limited",
        xpAwarded: 0,
        message: rl.reason || "Terlalu banyak pengiriman skor. Coba beberapa saat lagi.",
      },
      {
        status: 429,
        headers: rl.retryAfterSeconds
          ? { "Retry-After": String(rl.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  // 4. Verify optional server-issued session token ownership & elapsed time
  if (input.sessionToken) {
    const tokenCheck = verifySessionToken(
      input.sessionToken,
      user.id,
      input.gameSlug,
      input.durationSeconds
    );
    if (!tokenCheck.valid) {
      await logRejectedOrRateLimitedAudit({
        userId: user.id,
        gameId: null,
        idempotencyKey: input.idempotencyKey,
        score: input.score,
        durationSeconds: input.durationSeconds,
        status: "rejected",
        reason: tokenCheck.reason || "Invalid session token",
        ipHash,
      });
      return NextResponse.json<ScoreSubmissionResponse>(
        {
          ok: false,
          status: "rejected",
          xpAwarded: 0,
          message: tokenCheck.reason || "Token sesi tidak valid.",
        },
        { status: 403 }
      );
    }
  }

  // 5. Game-specific plausibility validation
  const ruleCheck = validateGameSpecificScore(
    input.gameSlug,
    input.score,
    input.durationSeconds
  );
  if (!ruleCheck.valid || !ruleCheck.rule) {
    await logRejectedOrRateLimitedAudit({
      userId: user.id,
      gameId: ruleCheck.rule?.gameId ?? null,
      idempotencyKey: input.idempotencyKey,
      score: input.score,
      durationSeconds: input.durationSeconds,
      status: "rejected",
      reason: ruleCheck.reason || "Score failed game-specific validation",
      ipHash,
    });
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "rejected",
        xpAwarded: 0,
        message: ruleCheck.reason || "Skor ditolak karena melanggar aturan validasi game.",
      },
      { status: 422 }
    );
  }

  const rule = ruleCheck.rule;

  // 6. Honest verification status & server-side XP calculation
  const verificationStatus = resolveVerificationStatus(rule, input.submissionSource);
  const { xpAwarded, reason: xpReason } = calculateServerXp({
    score: input.score,
    durationSeconds: input.durationSeconds,
    verificationStatus,
  });

  // 7. Fail closed if authoritative database persistence (service_role) is unavailable.
  //    Never fall back to unsafe in-memory persistence for competitive scores or XP.
  if (!hasAuthoritativeServiceRole()) {
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "service_unavailable",
        xpAwarded: 0,
        message:
          "Penyimpanan skor kompetitif server belum aktif. Hubungi administrator untuk mengaktifkan kredensial server.",
      },
      { status: 503 }
    );
  }

  const admin = getSupabaseServerClient(true);

  const { data: currentStat } = await admin
    .from("player_stats")
    .select("total_xp")
    .eq("user_id", user.id)
    .maybeSingle();

  const projectedXp = Number(currentStat?.total_xp || 0) + xpAwarded;
  const projectedTier = computePlayerTier(projectedXp).id;

  const { data, error } = await admin.rpc("submit_competitive_score", {
    p_user_id: user.id,
    p_game_id: rule.gameId,
    p_score: input.score,
    p_duration_seconds: input.durationSeconds,
    p_verification_status: verificationStatus,
    p_submission_source: input.submissionSource,
    p_idempotency_key: input.idempotencyKey,
    p_session_id: input.sessionId,
    p_xp_awarded: xpAwarded,
    p_xp_reason: xpReason,
    p_tier: projectedTier,
    p_client_ip_hash: ipHash,
    p_metadata: {
      has_session_token: Boolean(input.sessionToken),
      game_slug: input.gameSlug,
    },
  });

  if (error || !data) {
    if (error && isMissingRelationError(error)) {
      return NextResponse.json<ScoreSubmissionResponse>(
        {
          ok: false,
          status: "service_unavailable",
          xpAwarded: 0,
          message: "Migrasi database kompetitif belum aktif di server.",
        },
        { status: 503 }
      );
    }
    return NextResponse.json<ScoreSubmissionResponse>(
      {
        ok: false,
        status: "rejected",
        xpAwarded: 0,
        message: "Gagal menyimpan skor ke server kompetitif.",
      },
      { status: 500 }
    );
  }

  const result = data as {
    status: "accepted_verified" | "accepted_unverified" | "duplicate";
    score_id?: string;
    xp_awarded: number;
    total_xp: number;
    total_points: number;
    is_new_best?: boolean;
  };
  const totalXp = Number(result.total_xp || 0);
  const finalTier = computePlayerTier(totalXp).id;
  const computedLevel = computePlayerLevel(totalXp).level;

  let leveledUp = false;
  let unlockedAchievements: string[] = [];

  // 8. Evaluate Phase 2 progression (levels, achievements, daily/weekly quests) atomically
  if (result.status !== "duplicate") {
    const progRes = await admin.rpc("evaluate_player_progression", {
      p_user_id: user.id,
      p_game_id: rule.gameId,
      p_score: input.score,
      p_verification_status: verificationStatus,
      p_is_new_best: Boolean(result.is_new_best),
      p_new_level: computedLevel,
    });
    if (!progRes.error && progRes.data) {
      const pData = progRes.data as {
        leveled_up?: boolean;
        unlocked_achievements?: string[];
      };
      leveledUp = Boolean(pData.leveled_up);
      unlockedAchievements = Array.isArray(pData.unlocked_achievements)
        ? pData.unlocked_achievements
        : [];
    }
  }

  return NextResponse.json<ScoreSubmissionResponse>({
    ok: true,
    status: result.status,
    scoreId: result.score_id,
    verificationStatus,
    xpAwarded: Number(result.xp_awarded || 0),
    totalXp,
    totalPoints: Number(result.total_points || 0),
    level: computedLevel,
    leveledUp,
    unlockedAchievements,
    tier: finalTier,
    isNewBest: Boolean(result.is_new_best),
    message:
      result.status === "duplicate"
        ? "Skor sesi ini sudah tercatat sebelumnya."
        : result.xp_awarded > 0
        ? `Skor (${input.score}) tercatat (+${result.xp_awarded} XP aktivitas).`
        : `Skor (${input.score}) tercatat di papan peringkat.`,
  });
}

