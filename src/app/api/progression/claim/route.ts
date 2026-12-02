import { NextRequest, NextResponse } from "next/server";
import { computePlayerTier } from "@/lib/competitive";
import {
  ACHIEVEMENT_CATALOG,
  computePlayerLevel,
  getUtcDailyPeriodKey,
  getUtcWeeklyPeriodKey,
  LEVEL_REWARDS,
  QUEST_CATALOG,
  rewardClaimSchema,
} from "@/lib/progression";
import {
  getAuthenticatedUserFromRequest,
  isMissingRelationError,
} from "@/lib/server/authUser";
import { checkSubmissionRateLimit } from "@/lib/server/scoreSecurity";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

function hasAuthoritativeServiceRole(): boolean {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return Boolean(isSupabaseConfigured() && key.length >= 20 && !key.includes("placeholder"));
}

export async function POST(req: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, status: "unauthorized", message: "Autentikasi diperlukan untuk mengklaim hadiah." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, status: "invalid", message: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const parsed = rewardClaimSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        status: "invalid",
        message: parsed.error.issues[0]?.message || "Permintaan klaim tidak valid.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data;

  // Rate limit reward claims per user
  const rl = checkSubmissionRateLimit(user.id, `claim:${input.sourceType}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, status: "rate_limited", message: "Terlalu cepat mengklaim hadiah. Tunggu sebentar." },
      { status: 429 }
    );
  }

  // Fail closed if authoritative database persistence is unavailable
  if (!hasAuthoritativeServiceRole()) {
    return NextResponse.json(
      {
        ok: false,
        status: "service_unavailable",
        message: "Layanan klaim hadiah server belum aktif.",
      },
      { status: 503 }
    );
  }

  // Resolve authoritative reward definition on the server (never trust client reward amounts!)
  let rewardType: string;
  let rewardCode: string;
  let rewardLabel: string;
  let xpReward: number;
  let resolvedPeriodKey: string | null = null;

  const admin = getSupabaseServerClient(true);
  const { data: statRow } = await admin
    .from("player_stats")
    .select("total_xp, level")
    .eq("user_id", user.id)
    .maybeSingle();

  const currentXp = Number(statRow?.total_xp || 0);
  const currentLevel = computePlayerLevel(currentXp).level;

  if (input.sourceType === "level") {
    const def = LEVEL_REWARDS.find((r) => r.sourceId === input.sourceId);
    if (!def) {
      return NextResponse.json(
        { ok: false, status: "not_found", message: "Hadiah level tidak ditemukan." },
        { status: 404 }
      );
    }
    if (currentLevel < def.level) {
      return NextResponse.json(
        {
          ok: false,
          status: "not_eligible",
          message: `Capai Level ${def.level} terlebih dahulu untuk mengklaim hadiah ini.`,
        },
        { status: 403 }
      );
    }
    rewardType = def.rewardType;
    rewardCode = def.rewardCode;
    rewardLabel = def.rewardLabel;
    xpReward = def.xpReward;
  } else if (input.sourceType === "achievement") {
    const def = ACHIEVEMENT_CATALOG.find((a) => a.slug === input.sourceId);
    if (!def) {
      return NextResponse.json(
        { ok: false, status: "not_found", message: "Pencapaian tidak ditemukan." },
        { status: 404 }
      );
    }
    rewardType = def.rewardType || "xp_bonus";
    rewardCode = def.rewardCode || `ach_${def.slug}`;
    rewardLabel = def.rewardLabel || `+${def.xpReward} XP (${def.title})`;
    xpReward = def.xpReward;
  } else {
    const cadence = input.sourceType === "daily_quest" ? "daily" : "weekly";
    const def = QUEST_CATALOG.find((q) => q.slug === input.sourceId && q.cadence === cadence);
    if (!def) {
      return NextResponse.json(
        { ok: false, status: "not_found", message: "Misi tidak ditemukan." },
        { status: 404 }
      );
    }
    // Authoritative server UTC period key (never trust client clock for resets)
    resolvedPeriodKey = cadence === "daily" ? getUtcDailyPeriodKey() : getUtcWeeklyPeriodKey();
    rewardType = def.rewardType || "xp_bonus";
    rewardCode = def.rewardCode || `quest_${def.slug}`;
    rewardLabel = def.rewardLabel || `+${def.xpReward} XP (${def.title})`;
    xpReward = def.xpReward;
  }

  const projectedXp = currentXp + xpReward;
  const projectedLevel = computePlayerLevel(projectedXp).level;
  const projectedTier = computePlayerTier(projectedXp).id;

  const { data, error } = await admin.rpc("claim_progression_reward", {
    p_user_id: user.id,
    p_source_type: input.sourceType,
    p_source_id: input.sourceId,
    p_idempotency_key: input.idempotencyKey,
    p_reward_type: rewardType,
    p_reward_code: rewardCode,
    p_reward_label: rewardLabel,
    p_xp_reward: xpReward,
    p_new_level: projectedLevel,
    p_new_tier: projectedTier,
    p_period_key: resolvedPeriodKey,
  });

  if (error || !data) {
    if (error && isMissingRelationError(error)) {
      return NextResponse.json(
        { ok: false, status: "service_unavailable", message: "Migrasi progres pemain belum aktif." },
        { status: 503 }
      );
    }
    return NextResponse.json(
      { ok: false, status: "error", message: "Gagal memproses klaim hadiah." },
      { status: 500 }
    );
  }

  const result = data as {
    status: "claimed" | "already_claimed" | "not_eligible";
    xp_awarded?: number;
    total_xp?: number;
    level?: number;
  };

  if (result.status === "not_eligible") {
    return NextResponse.json(
      {
        ok: false,
        status: "not_eligible",
        xpAwarded: 0,
        message: "Syarat belum terpenuhi atau hadiah sudah diklaim.",
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    status: result.status,
    xpAwarded: Number(result.xp_awarded || 0),
    totalXp: Number(result.total_xp || projectedXp),
    level: Number(result.level || projectedLevel),
    rewardLabel,
    message:
      result.status === "already_claimed"
        ? "Hadiah ini sudah pernah diklaim sebelumnya."
        : `Hadiah berhasil diklaim: ${rewardLabel}!`,
  });
}

