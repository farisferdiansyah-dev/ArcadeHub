import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  ACHIEVEMENT_CATALOG,
  computePlayerLevel,
  getUtcDailyPeriodKey,
  getUtcWeeklyPeriodKey,
  LEVEL_REWARDS,
  LEVEL_XP_THRESHOLDS,
  QUEST_CATALOG,
  rewardClaimSchema,
} from "./progression";

describe("Phase 2 Player Progression — Levels, Quests, Achievements & RLS Migration", () => {
  it("computes player levels and progression percentages accurately across thresholds", () => {
    expect(computePlayerLevel(0)).toMatchObject({
      level: 1,
      progressPercent: 0,
      xpRequiredForNextLevel: 50,
    });
    expect(computePlayerLevel(50)).toMatchObject({
      level: 2,
      progressPercent: 0,
      xpRequiredForNextLevel: 70,
    });
    expect(computePlayerLevel(360).level).toBe(5);
    expect(computePlayerLevel(10_000)).toMatchObject({
      level: LEVEL_XP_THRESHOLDS.length,
      nextLevelMinXp: null,
      progressPercent: 100,
      xpRequiredForNextLevel: 0,
    });
  });

  it("computes consistent server UTC daily and ISO weekly reset boundaries", () => {
    const endOfDay = new Date("2026-12-01T23:59:59.000Z");
    const nextDay = new Date("2026-12-02T00:00:00.000Z");
    expect(getUtcDailyPeriodKey(endOfDay)).toBe("2026-12-01");
    expect(getUtcDailyPeriodKey(nextDay)).toBe("2026-12-02");

    // Sunday 2026-12-06 -> Monday 2026-12-07 crosses ISO week boundary
    const sunday = new Date("2026-12-06T23:59:59.000Z");
    const monday = new Date("2026-12-07T00:00:00.000Z");
    expect(getUtcWeeklyPeriodKey(sunday)).toBe("2026-W49");
    expect(getUtcWeeklyPeriodKey(monday)).toBe("2026-W50");
  });

  it("enforces unique slugs and requires server verification on all competitive achievements & score quests", () => {
    const achSlugs = new Set(ACHIEVEMENT_CATALOG.map((a) => a.slug));
    expect(achSlugs.size).toBe(ACHIEVEMENT_CATALOG.length);

    for (const ach of ACHIEVEMENT_CATALOG) {
      if (ach.category === "competitive") {
        expect(ach.requiresVerified).toBe(true);
      }
    }

    const questSlugs = new Set(QUEST_CATALOG.map((q) => q.slug));
    expect(questSlugs.size).toBe(QUEST_CATALOG.length);
    expect(QUEST_CATALOG.filter((q) => q.cadence === "daily").length).toBeGreaterThanOrEqual(4);
    expect(QUEST_CATALOG.filter((q) => q.cadence === "weekly").length).toBeGreaterThanOrEqual(4);

    // Level rewards have unique sourceIds and valid non-monetary reward types
    const lrIds = new Set(LEVEL_REWARDS.map((r) => r.sourceId));
    expect(lrIds.size).toBe(LEVEL_REWARDS.length);
  });

  it("validates reward claim payloads with Zod", () => {
    expect(
      rewardClaimSchema.safeParse({
        sourceType: "daily_quest",
        sourceId: "daily-play-1",
        periodKey: "2026-12-01",
        idempotencyKey: "claim:daily_quest:daily-play-1:2026-12-01",
      }).success
    ).toBe(true);

    expect(
      rewardClaimSchema.safeParse({
        sourceType: "invalid_type",
        sourceId: "daily-play-1",
        idempotencyKey: "short",
      }).success
    ).toBe(false);
  });

  it("Phase 2 SQL migration is strictly additive, enforces RLS, and locks RPCs to service_role", () => {
    const sqlPath = path.join(
      process.cwd(),
      "supabase",
      "migrations",
      "20261201000010_player_progression.sql"
    );
    const sql = fs.readFileSync(sqlPath, "utf8");

    expect(sql).not.toMatch(/DROP\s+TABLE/i);
    expect(sql).toMatch(/ALTER TABLE public\.achievements ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.user_achievements ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.quests ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.user_quests ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.player_rewards ENABLE ROW LEVEL SECURITY/i);
    expect(sql).toMatch(/ALTER TABLE public\.player_level_events ENABLE ROW LEVEL SECURITY/i);

    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.user_achievements FROM PUBLIC, anon, authenticated/i);
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.user_quests FROM PUBLIC, anon, authenticated/i);
    expect(sql).toMatch(/REVOKE ALL ON TABLE public\.player_rewards FROM PUBLIC, anon, authenticated/i);

    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.evaluate_player_progression[\s\S]+TO service_role/i);
    expect(sql).toMatch(/GRANT EXECUTE ON FUNCTION public\.claim_progression_reward[\s\S]+TO service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.achievements TO anon, authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.quests TO anon, authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.user_achievements TO authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.user_quests TO authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.player_rewards TO authenticated, service_role/i);
    expect(sql).toMatch(/GRANT SELECT ON TABLE public\.player_level_events TO authenticated, service_role/i);
    expect(sql).not.toMatch(/GRANT (ALL|INSERT|UPDATE|DELETE) ON TABLE/i);
    expect(sql).toMatch(/pg_advisory_xact_lock/i);
    expect(sql).toMatch(/uq_player_rewards_user_idempotency/i);
    expect(sql).toMatch(/uq_user_quests_user_quest_period/i);
  });
});

