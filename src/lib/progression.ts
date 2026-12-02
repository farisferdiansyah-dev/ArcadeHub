import { z } from "zod";
import { PlayerTierId } from "@/types";

export type AchievementCategory =
  | "milestone"
  | "skill"
  | "explorer"
  | "dedication"
  | "competitive";

export type AchievementRarity = "common" | "rare" | "epic" | "legendary";
export type QuestCadence = "daily" | "weekly";
export type RewardType = "badge" | "title" | "frame" | "xp_bonus";
export type RewardSourceType = "level" | "achievement" | "daily_quest" | "weekly_quest";

export interface PlayerLevelInfo {
  level: number;
  currentXp: number;
  currentLevelMinXp: number;
  nextLevelMinXp: number | null;
  xpIntoLevel: number;
  xpRequiredForNextLevel: number;
  progressPercent: number;
}

export interface LevelRewardDefinition {
  level: number;
  sourceId: string;
  rewardType: RewardType;
  rewardCode: string;
  rewardLabel: string;
  xpReward: number;
}

export interface AchievementCatalogItem {
  slug: string;
  title: string;
  description: string;
  category: AchievementCategory;
  rarity: AchievementRarity;
  xpReward: number;
  targetValue: number;
  requiresVerified: boolean;
  rewardType: RewardType | null;
  rewardCode: string | null;
  rewardLabel: string | null;
}

export interface QuestCatalogItem {
  slug: string;
  title: string;
  description: string;
  cadence: QuestCadence;
  targetValue: number;
  xpReward: number;
  requiresVerified: boolean;
  rewardType: RewardType | null;
  rewardCode: string | null;
  rewardLabel: string | null;
}

/**
 * Authoritative centralized XP thresholds for Levels 1..15.
 * Single source of truth used by both backend APIs and frontend progress displays.
 */
export const LEVEL_XP_THRESHOLDS: ReadonlyArray<number> = [
  0,     // Level 1
  50,    // Level 2
  120,   // Level 3
  220,   // Level 4
  360,   // Level 5
  540,   // Level 6
  780,   // Level 7
  1080,  // Level 8
  1450,  // Level 9
  1900,  // Level 10
  2450,  // Level 11
  3100,  // Level 12
  3900,  // Level 13
  4900,  // Level 14
  6200,  // Level 15 (Max)
];

export function computePlayerLevel(totalXp: number): PlayerLevelInfo {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let idx = 0;
  for (let i = 0; i < LEVEL_XP_THRESHOLDS.length; i++) {
    if (safeXp >= LEVEL_XP_THRESHOLDS[i]) {
      idx = i;
    }
  }
  const level = idx + 1;
  const currentLevelMinXp = LEVEL_XP_THRESHOLDS[idx];
  const nextLevelMinXp = LEVEL_XP_THRESHOLDS[idx + 1] ?? null;

  if (nextLevelMinXp === null) {
    return {
      level,
      currentXp: safeXp,
      currentLevelMinXp,
      nextLevelMinXp: null,
      xpIntoLevel: safeXp - currentLevelMinXp,
      xpRequiredForNextLevel: 0,
      progressPercent: 100,
    };
  }

  const span = Math.max(1, nextLevelMinXp - currentLevelMinXp);
  const xpIntoLevel = safeXp - currentLevelMinXp;
  return {
    level,
    currentXp: safeXp,
    currentLevelMinXp,
    nextLevelMinXp,
    xpIntoLevel,
    xpRequiredForNextLevel: Math.max(0, nextLevelMinXp - safeXp),
    progressPercent: Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100))),
  };
}

export const LEVEL_REWARDS: ReadonlyArray<LevelRewardDefinition> = [
  {
    level: 2,
    sourceId: "level-2",
    rewardType: "badge",
    rewardCode: "badge_lv2_initiate",
    rewardLabel: "Lencana Inisiator Lv.2",
    xpReward: 15,
  },
  {
    level: 3,
    sourceId: "level-3",
    rewardType: "title",
    rewardCode: "title_challenger",
    rewardLabel: "Gelar: Penantang Arkade",
    xpReward: 25,
  },
  {
    level: 5,
    sourceId: "level-5",
    rewardType: "frame",
    rewardCode: "frame_crimson_panel",
    rewardLabel: "Bingkai: Panel Crimson",
    xpReward: 40,
  },
  {
    level: 8,
    sourceId: "level-8",
    rewardType: "title",
    rewardCode: "title_pixel_master",
    rewardLabel: "Gelar: Master Piksel",
    xpReward: 60,
  },
  {
    level: 10,
    sourceId: "level-10",
    rewardType: "frame",
    rewardCode: "frame_ink_legend",
    rewardLabel: "Bingkai: Legenda Tinta",
    xpReward: 100,
  },
];

export const ACHIEVEMENT_CATALOG: ReadonlyArray<AchievementCatalogItem> = [
  {
    slug: "first-game",
    title: "Langkah Pertama",
    description: "Selesaikan sesi permainan pertamamu di ArcadeHub.",
    category: "milestone",
    rarity: "common",
    xpReward: 25,
    targetValue: 1,
    requiresVerified: false,
    rewardType: "badge",
    rewardCode: "badge_first_step",
    rewardLabel: "Lencana Langkah Pertama",
  },
  {
    slug: "first-personal-best",
    title: "Rekor Perdana",
    description: "Catat skor pribadi terbaik pertamamu.",
    category: "milestone",
    rarity: "common",
    xpReward: 30,
    targetValue: 1,
    requiresVerified: false,
    rewardType: "badge",
    rewardCode: "badge_first_pb",
    rewardLabel: "Lencana Rekor Perdana",
  },
  {
    slug: "multi-game-explorer",
    title: "Penjelajah Arkade",
    description: "Mainkan minimal 3 game berbeda di ArcadeHub.",
    category: "explorer",
    rarity: "rare",
    xpReward: 60,
    targetValue: 3,
    requiresVerified: false,
    rewardType: "title",
    rewardCode: "title_explorer",
    rewardLabel: "Gelar: Penjelajah Arkade",
  },
  {
    slug: "dedicated-player",
    title: "Pemain Setia",
    description: "Selesaikan 10 sesi permainan di ArcadeHub.",
    category: "dedication",
    rarity: "rare",
    xpReward: 80,
    targetValue: 10,
    requiresVerified: false,
    rewardType: "frame",
    rewardCode: "frame_ink_border",
    rewardLabel: "Bingkai: Garis Tinta",
  },
  {
    slug: "score-milestone",
    title: "Pemburu Skor Terverifikasi",
    description: "Raih skor terverifikasi server minimal 500 poin.",
    category: "competitive",
    rarity: "epic",
    xpReward: 120,
    targetValue: 500,
    requiresVerified: true,
    rewardType: "badge",
    rewardCode: "badge_verified_500",
    rewardLabel: "Lencana Skor Terverifikasi",
  },
  {
    slug: "weekly-champion",
    title: "Juara Kompetitif",
    description: "Raih skor terverifikasi server minimal 2.000 poin.",
    category: "competitive",
    rarity: "legendary",
    xpReward: 200,
    targetValue: 2000,
    requiresVerified: true,
    rewardType: "title",
    rewardCode: "title_champion",
    rewardLabel: "Gelar: Juara Kompetitif",
  },
  {
    slug: "level-5-veteran",
    title: "Veteran Level 5",
    description: "Capai Level 5 melalui aktivitas dan misi.",
    category: "dedication",
    rarity: "epic",
    xpReward: 100,
    targetValue: 5,
    requiresVerified: false,
    rewardType: "frame",
    rewardCode: "frame_crimson_edge",
    rewardLabel: "Bingkai: Tepi Crimson",
  },
];

export const QUEST_CATALOG: ReadonlyArray<QuestCatalogItem> = [
  {
    slug: "daily-play-1",
    title: "Pemanasan Harian",
    description: "Selesaikan 1 sesi permainan hari ini.",
    cadence: "daily",
    targetValue: 1,
    xpReward: 20,
    requiresVerified: false,
    rewardType: "xp_bonus",
    rewardCode: "xp_daily_1",
    rewardLabel: "+20 XP Harian",
  },
  {
    slug: "daily-play-2-games",
    title: "Variasi Arkade",
    description: "Mainkan 2 game berbeda hari ini.",
    cadence: "daily",
    targetValue: 2,
    xpReward: 35,
    requiresVerified: false,
    rewardType: "xp_bonus",
    rewardCode: "xp_daily_2",
    rewardLabel: "+35 XP Eksplorasi",
  },
  {
    slug: "daily-beat-pb",
    title: "Lampaui Rekor",
    description: "Pecahkan rekor skor pribadimu hari ini.",
    cadence: "daily",
    targetValue: 1,
    xpReward: 40,
    requiresVerified: false,
    rewardType: "badge",
    rewardCode: "badge_daily_pb",
    rewardLabel: "Lencana Pemecah Rekor",
  },
  {
    slug: "daily-verified-score",
    title: "Tantangan Terverifikasi",
    description: "Capai skor terverifikasi server minimal 300 hari ini.",
    cadence: "daily",
    targetValue: 300,
    xpReward: 50,
    requiresVerified: true,
    rewardType: "xp_bonus",
    rewardCode: "xp_daily_verified",
    rewardLabel: "+50 XP Kompetitif",
  },
  {
    slug: "weekly-play-5",
    title: "Maraton Mingguan",
    description: "Selesaikan 5 sesi permainan minggu ini.",
    cadence: "weekly",
    targetValue: 5,
    xpReward: 75,
    requiresVerified: false,
    rewardType: "xp_bonus",
    rewardCode: "xp_weekly_5",
    rewardLabel: "+75 XP Mingguan",
  },
  {
    slug: "weekly-play-4-games",
    title: "Penguasa Katalog",
    description: "Mainkan keempat game ArcadeHub minggu ini.",
    cadence: "weekly",
    targetValue: 4,
    xpReward: 100,
    requiresVerified: false,
    rewardType: "title",
    rewardCode: "title_catalog_master",
    rewardLabel: "Gelar: Penguasa Katalog",
  },
  {
    slug: "weekly-beat-3-pb",
    title: "Tiga Rekor Baru",
    description: "Pecahkan rekor skor pribadi 3 kali minggu ini.",
    cadence: "weekly",
    targetValue: 3,
    xpReward: 110,
    requiresVerified: false,
    rewardType: "frame",
    rewardCode: "frame_weekly_gold",
    rewardLabel: "Bingkai: Edisi Mingguan",
  },
  {
    slug: "weekly-verified-champion",
    title: "Elit Mingguan",
    description: "Capai skor terverifikasi server minimal 1.000 minggu ini.",
    cadence: "weekly",
    targetValue: 1000,
    xpReward: 150,
    requiresVerified: true,
    rewardType: "badge",
    rewardCode: "badge_weekly_elite",
    rewardLabel: "Lencana Elit Mingguan",
  },
];

/** Server-authoritative UTC daily key: YYYY-MM-DD */
export function getUtcDailyPeriodKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

/** Server-authoritative ISO-8601 UTC weekly key: YYYY-Www */
export function getUtcWeeklyPeriodKey(date = new Date()): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export const rewardClaimSchema = z.object({
  sourceType: z.enum(["level", "achievement", "daily_quest", "weekly_quest"]),
  sourceId: z
    .string()
    .trim()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9-]+$/, "Format ID hadiah tidak valid."),
  periodKey: z
    .string()
    .trim()
    .min(7)
    .max(16)
    .regex(/^[0-9W-]+$/)
    .optional(),
  idempotencyKey: z
    .string()
    .trim()
    .min(8)
    .max(160)
    .regex(/^[a-zA-Z0-9._:-]+$/),
});

export type RewardClaimInput = z.infer<typeof rewardClaimSchema>;

export interface UserAchievementView extends AchievementCatalogItem {
  progress: number;
  unlockedAt: string | null;
  claimedAt: string | null;
}

export interface UserQuestView extends QuestCatalogItem {
  periodKey: string;
  progress: number;
  completedAt: string | null;
  claimedAt: string | null;
}

export interface PlayerRewardRecord {
  id: string;
  rewardType: RewardType;
  rewardCode: string;
  rewardLabel: string;
  sourceType: RewardSourceType;
  sourceId: string;
  claimedAt: string;
}

export interface PlayerProgressionSnapshot {
  userId: string;
  totalXp: number;
  levelInfo: PlayerLevelInfo;
  tierId: PlayerTierId;
  dailyPeriodKey: string;
  weeklyPeriodKey: string;
  achievements: UserAchievementView[];
  dailyQuests: UserQuestView[];
  weeklyQuests: UserQuestView[];
  levelRewards: Array<LevelRewardDefinition & { eligible: boolean; claimed: boolean }>;
  claimedRewards: PlayerRewardRecord[];
  recentLevelEvents: Array<{
    id: string;
    fromLevel: number;
    toLevel: number;
    totalXpAtEvent: number;
    createdAt: string;
  }>;
  cloudAvailable: boolean;
}

