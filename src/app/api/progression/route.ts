import { NextRequest, NextResponse } from "next/server";
import { computePlayerTier } from "@/lib/competitive";
import {
  ACHIEVEMENT_CATALOG,
  computePlayerLevel,
  getUtcDailyPeriodKey,
  getUtcWeeklyPeriodKey,
  LEVEL_REWARDS,
  PlayerProgressionSnapshot,
  PlayerRewardRecord,
  QUEST_CATALOG,
  UserAchievementView,
  UserQuestView,
} from "@/lib/progression";
import {
  getAuthenticatedUserFromRequest,
  isMissingRelationError,
} from "@/lib/server/authUser";
import { getSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const user = await getAuthenticatedUserFromRequest(req);
  if (!user) {
    return NextResponse.json(
      { ok: false, message: "Autentikasi diperlukan untuk melihat progres pemain." },
      { status: 401 }
    );
  }

  const now = new Date();
  const dailyPeriodKey = getUtcDailyPeriodKey(now);
  const weeklyPeriodKey = getUtcWeeklyPeriodKey(now);

  const buildEmptySnapshot = (cloudAvailable: boolean): PlayerProgressionSnapshot => ({
    userId: user.id,
    totalXp: 0,
    levelInfo: computePlayerLevel(0),
    tierId: computePlayerTier(0).id,
    dailyPeriodKey,
    weeklyPeriodKey,
    achievements: ACHIEVEMENT_CATALOG.map((a) => ({
      ...a,
      progress: 0,
      unlockedAt: null,
      claimedAt: null,
    })),
    dailyQuests: QUEST_CATALOG.filter((q) => q.cadence === "daily").map((q) => ({
      ...q,
      periodKey: dailyPeriodKey,
      progress: 0,
      completedAt: null,
      claimedAt: null,
    })),
    weeklyQuests: QUEST_CATALOG.filter((q) => q.cadence === "weekly").map((q) => ({
      ...q,
      periodKey: weeklyPeriodKey,
      progress: 0,
      completedAt: null,
      claimedAt: null,
    })),
    levelRewards: LEVEL_REWARDS.map((r) => ({ ...r, eligible: false, claimed: false })),
    claimedRewards: [],
    recentLevelEvents: [],
    cloudAvailable,
  });

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  if (!isSupabaseConfigured() || serviceKey.length < 20 || serviceKey.includes("placeholder")) {
    return NextResponse.json({ ok: true, data: buildEmptySnapshot(false) });
  }

  const admin = getSupabaseServerClient(true);
  const [statRes, achCatRes, userAchRes, questCatRes, userQuestRes, rewardRes, lvlEventsRes] =
    await Promise.all([
      admin.from("player_stats").select("total_xp, level, tier").eq("user_id", user.id).maybeSingle(),
      admin.from("achievements").select("*"),
      admin.from("user_achievements").select("*").eq("user_id", user.id),
      admin.from("quests").select("*").eq("is_active", true),
      admin
        .from("user_quests")
        .select("*")
        .eq("user_id", user.id)
        .in("period_key", [dailyPeriodKey, weeklyPeriodKey]),
      admin
        .from("player_rewards")
        .select("*")
        .eq("user_id", user.id)
        .order("claimed_at", { ascending: false })
        .limit(30),
      admin
        .from("player_level_events")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  if (isMissingRelationError(achCatRes.error) || isMissingRelationError(questCatRes.error)) {
    return NextResponse.json({ ok: true, data: buildEmptySnapshot(false) });
  }

  const totalXp = Number(statRes.data?.total_xp || 0);
  const levelInfo = computePlayerLevel(totalXp);
  const tierId = computePlayerTier(totalXp).id;

  const userAchById = new Map<string, Record<string, unknown>>();
  for (const row of userAchRes.data || []) {
    userAchById.set(String(row.achievement_id), row as Record<string, unknown>);
  }

  const achievements: UserAchievementView[] = (achCatRes.data || []).map((row) => {
    const ua = userAchById.get(String(row.id));
    return {
      slug: String(row.slug),
      title: String(row.title),
      description: String(row.description),
      category: row.category,
      rarity: row.rarity,
      xpReward: Number(row.xp_reward || 0),
      targetValue: Number(row.target_value || 1),
      requiresVerified: Boolean(row.requires_verified),
      rewardType: row.reward_type || null,
      rewardCode: row.reward_code || null,
      rewardLabel: row.reward_label || null,
      progress: Number(ua?.progress || 0),
      unlockedAt: (ua?.unlocked_at as string | null) ?? null,
      claimedAt: (ua?.claimed_at as string | null) ?? null,
    };
  });

  const userQuestByKey = new Map<string, Record<string, unknown>>();
  for (const row of userQuestRes.data || []) {
    userQuestByKey.set(`${row.quest_id}:${row.period_key}`, row as Record<string, unknown>);
  }

  const mapQuests = (cadence: "daily" | "weekly", periodKey: string): UserQuestView[] =>
    (questCatRes.data || [])
      .filter((q) => q.cadence === cadence)
      .map((q) => {
        const uq = userQuestByKey.get(`${q.id}:${periodKey}`);
        return {
          slug: String(q.slug),
          title: String(q.title),
          description: String(q.description),
          cadence,
          targetValue: Number(q.target_value || 1),
          xpReward: Number(q.xp_reward || 0),
          requiresVerified: Boolean(q.requires_verified),
          rewardType: q.reward_type || null,
          rewardCode: q.reward_code || null,
          rewardLabel: q.reward_label || null,
          periodKey,
          progress: Number(uq?.progress || 0),
          completedAt: (uq?.completed_at as string | null) ?? null,
          claimedAt: (uq?.claimed_at as string | null) ?? null,
        };
      });

  const claimedRewards: PlayerRewardRecord[] = (rewardRes.data || []).map((r) => ({
    id: String(r.id),
    rewardType: r.reward_type,
    rewardCode: String(r.reward_code),
    rewardLabel: String(r.reward_label),
    sourceType: r.source_type,
    sourceId: String(r.source_id),
    claimedAt: String(r.claimed_at),
  }));

  const claimedLevelIds = new Set(
    claimedRewards.filter((r) => r.sourceType === "level").map((r) => r.sourceId)
  );

  const levelRewards = LEVEL_REWARDS.map((lr) => ({
    ...lr,
    eligible: levelInfo.level >= lr.level,
    claimed: claimedLevelIds.has(lr.sourceId),
  }));

  const recentLevelEvents = (lvlEventsRes.data || []).map((e) => ({
    id: String(e.id),
    fromLevel: Number(e.from_level),
    toLevel: Number(e.to_level),
    totalXpAtEvent: Number(e.total_xp_at_event),
    createdAt: String(e.created_at),
  }));

  const snapshot: PlayerProgressionSnapshot = {
    userId: user.id,
    totalXp,
    levelInfo,
    tierId,
    dailyPeriodKey,
    weeklyPeriodKey,
    achievements,
    dailyQuests: mapQuests("daily", dailyPeriodKey),
    weeklyQuests: mapQuests("weekly", weeklyPeriodKey),
    levelRewards,
    claimedRewards,
    recentLevelEvents,
    cloudAvailable: true,
  };

  return NextResponse.json({ ok: true, data: snapshot });
}

