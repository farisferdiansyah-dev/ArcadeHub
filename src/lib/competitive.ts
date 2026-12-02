import { z } from "zod";
import {
  PlayerTierId,
  PlayerTierInfo,
  ScoreSubmissionSource,
  ScoreVerificationStatus,
  XpTransactionReason,
} from "@/types";

export const PLAYER_TIERS: ReadonlyArray<{
  id: PlayerTierId;
  label: string;
  minXp: number;
}> = [
  { id: "rookie", label: "Pemula", minXp: 0 },
  { id: "bronze", label: "Perunggu", minXp: 100 },
  { id: "silver", label: "Perak", minXp: 300 },
  { id: "gold", label: "Emas", minXp: 700 },
  { id: "platinum", label: "Platinum", minXp: 1500 },
  { id: "diamond", label: "Berlian", minXp: 3000 },
  { id: "master", label: "Master", minXp: 6000 },
  { id: "grandmaster", label: "Grandmaster", minXp: 12000 },
];

export function computePlayerTier(totalXp: number): PlayerTierInfo {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let currentIdx = 0;
  for (let i = 0; i < PLAYER_TIERS.length; i++) {
    if (safeXp >= PLAYER_TIERS[i].minXp) {
      currentIdx = i;
    }
  }
  const current = PLAYER_TIERS[currentIdx];
  const next = PLAYER_TIERS[currentIdx + 1] ?? null;

  if (!next) {
    return {
      id: current.id,
      label: current.label,
      minXp: current.minXp,
      nextTierMinXp: null,
      progressPercent: 100,
      xpToNextTier: 0,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round(((safeXp - current.minXp) / span) * 100))
  );

  return {
    id: current.id,
    label: current.label,
    minXp: current.minXp,
    nextTierMinXp: next.minXp,
    progressPercent,
    xpToNextTier: Math.max(0, next.minXp - safeXp),
  };
}

export interface GameScoreRule {
  slug: string;
  gameId: string;
  title: string;
  minScore: number;
  maxScore: number;
  scoreStep: number;
  maxPointsPerSecond: number;
  gracePoints: number;
  minDurationSecondsForPositiveScore: number;
  supportsServerAuthoritativeVerification: boolean;
}

export const GAME_VALIDATION_RULES: Record<string, GameScoreRule> = {
  "2048": {
    slug: "2048",
    gameId: "a0000001-0000-0000-0000-000000000001",
    title: "2048",
    minScore: 0,
    maxScore: 500_000,
    scoreStep: 4,
    maxPointsPerSecond: 120,
    gracePoints: 256,
    minDurationSecondsForPositiveScore: 1,
    supportsServerAuthoritativeVerification: false,
  },
  "canvas-breakout": {
    slug: "canvas-breakout",
    gameId: "a0000001-0000-0000-0000-000000000002",
    title: "Canvas Breakout",
    minScore: 0,
    maxScore: 240,
    scoreStep: 10,
    maxPointsPerSecond: 30,
    gracePoints: 40,
    minDurationSecondsForPositiveScore: 1,
    supportsServerAuthoritativeVerification: false,
  },
  "chromium-dino": {
    slug: "chromium-dino",
    gameId: "a0000001-0000-0000-0000-000000000003",
    title: "Dino Runner",
    minScore: 0,
    maxScore: 50_000,
    scoreStep: 10,
    maxPointsPerSecond: 20,
    gracePoints: 30,
    minDurationSecondsForPositiveScore: 1,
    supportsServerAuthoritativeVerification: false,
  },
  "retro-snake": {
    slug: "retro-snake",
    gameId: "a0000001-0000-0000-0000-000000000004",
    title: "Retro Snake",
    minScore: 0,
    maxScore: 4_000,
    scoreStep: 10,
    maxPointsPerSecond: 25,
    gracePoints: 40,
    minDurationSecondsForPositiveScore: 1,
    supportsServerAuthoritativeVerification: false,
  },
};

export const XP_RULES = {
  /** Minimum valid session duration (seconds) to earn activity XP */
  minActivityDurationSeconds: 10,
  /** Base activity XP for completing a valid session */
  baseActivityXp: 10,
  /** Extra activity XP per full 30 seconds of play */
  activityXpPer30Sec: 5,
  /** Hard cap on activity XP per single session (anti-farming) */
  maxActivityXpPerSession: 30,
  /** Hard cap on competitive score bonus XP (ONLY for server-verified scores) */
  maxVerifiedScoreBonusXp: 120,
} as const;

export const scoreSubmissionSchema = z.object({
  gameSlug: z
    .string()
    .trim()
    .min(2, "Slug game tidak valid.")
    .max(64, "Slug game terlalu panjang.")
    .regex(/^[a-z0-9-]+$/, "Format slug game tidak valid."),
  score: z
    .number()
    .int("Skor harus berupa bilangan bulat.")
    .min(0, "Skor tidak boleh negatif.")
    .max(10_000_000, "Skor melampaui batas maksimum."),
  durationSeconds: z
    .number()
    .int("Durasi harus berupa bilangan bulat.")
    .min(1, "Durasi minimal 1 detik.")
    .max(86_400, "Durasi melampaui batas maksimum."),
  sessionId: z
    .string()
    .trim()
    .min(8, "ID sesi tidak valid.")
    .max(128, "ID sesi terlalu panjang.")
    .regex(/^[a-zA-Z0-9._:-]+$/, "Karakter ID sesi tidak diizinkan."),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Kunci idempotensi minimal 8 karakter.")
    .max(128, "Kunci idempotensi maksimal 128 karakter.")
    .regex(/^[a-zA-Z0-9._:-]+$/, "Karakter kunci idempotensi tidak diizinkan."),
  submissionSource: z
    .enum(["iframe_postmessage", "server_authoritative"])
    .default("iframe_postmessage"),
  sessionToken: z.string().trim().min(16).max(512).optional(),
});

export type ScoreSubmissionInput = z.infer<typeof scoreSubmissionSchema>;

export interface ScoreValidationResult {
  valid: boolean;
  reason?: string;
  rule?: GameScoreRule;
}

export function validateGameSpecificScore(
  gameSlug: string,
  score: number,
  durationSeconds: number
): ScoreValidationResult {
  const rule = GAME_VALIDATION_RULES[gameSlug];
  if (!rule) {
    return { valid: false, reason: `Game '${gameSlug}' tidak terdaftar dalam sistem kompetitif.` };
  }

  if (!Number.isInteger(score) || score < rule.minScore || score > rule.maxScore) {
    return {
      valid: false,
      reason: `Skor ${score} di luar rentang valid [${rule.minScore}..${rule.maxScore}] untuk ${rule.title}.`,
      rule,
    };
  }

  if (score > 0 && score % rule.scoreStep !== 0) {
    return {
      valid: false,
      reason: `Skor ${score} tidak sesuai kelipatan valid (${rule.scoreStep}) untuk ${rule.title}.`,
      rule,
    };
  }

  if (score > 0 && durationSeconds < rule.minDurationSecondsForPositiveScore) {
    return {
      valid: false,
      reason: `Durasi bermain (${durationSeconds}d) terlalu singkat untuk skor ${score}.`,
      rule,
    };
  }

  const maxPlausibleScore = rule.gracePoints + durationSeconds * rule.maxPointsPerSecond;
  if (score > maxPlausibleScore) {
    return {
      valid: false,
      reason: `Laju skor (${score} dalam ${durationSeconds}d) melampaui batas wajar ${rule.title}.`,
      rule,
    };
  }

  return { valid: true, rule };
}

/**
 * Honest verification classification:
 * - Client-side iframe HTML5 games CANNOT be cryptographically verified by the server,
 *   so they are always marked 'unverified' even after passing plausibility rules.
 * - 'verified' is reserved strictly for server-authoritative game engines.
 */
export function resolveVerificationStatus(
  rule: GameScoreRule,
  submissionSource: ScoreSubmissionSource
): ScoreVerificationStatus {
  if (
    submissionSource === "server_authoritative" &&
    rule.supportsServerAuthoritativeVerification
  ) {
    return "verified";
  }
  return "unverified";
}

/**
 * Server-side XP calculation:
 * - Unverified iframe scores NEVER earn competitive score-scaled bonus XP.
 *   They only earn capped activity/participation XP when duration >= 10s.
 * - Verified server-authoritative scores earn activity XP + score-scaled competitive bonus XP.
 */
export function calculateServerXp(params: {
  score: number;
  durationSeconds: number;
  verificationStatus: ScoreVerificationStatus;
}): { xpAwarded: number; reason: XpTransactionReason } {
  const { score, durationSeconds, verificationStatus } = params;

  if (durationSeconds < XP_RULES.minActivityDurationSeconds) {
    return { xpAwarded: 0, reason: "activity_session" };
  }

  const timeSteps = Math.floor((durationSeconds - XP_RULES.minActivityDurationSeconds) / 30);
  const activityXp = Math.min(
    XP_RULES.maxActivityXpPerSession,
    XP_RULES.baseActivityXp + Math.max(0, timeSteps) * XP_RULES.activityXpPer30Sec
  );

  if (verificationStatus !== "verified") {
    // Strictly NO competitive score XP for unverified iframe scores
    return { xpAwarded: activityXp, reason: "activity_session" };
  }

  const scoreBonus = Math.min(
    XP_RULES.maxVerifiedScoreBonusXp,
    Math.floor(Math.sqrt(Math.max(0, score)) * 2)
  );
  return {
    xpAwarded: activityXp + scoreBonus,
    reason: scoreBonus > 0 ? "verified_score_bonus" : "activity_session",
  };
}

