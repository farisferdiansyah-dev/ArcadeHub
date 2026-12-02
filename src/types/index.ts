export type GameSourceType = "open_source" | "authorized_embed" | "external_link";
export type UserRole = "player" | "admin";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Profile {
  id: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  id: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface Game {
  id: string;
  title: string;
  slug: string;
  description: string;
  categoryId: string;
  sourceType: GameSourceType;
  playUrl: string;
  embedAllowed: boolean;
  thumbnailUrl: string;
  bannerUrl: string | null;
  author: string;
  license: string;
  sourceCodeUrl: string | null;
  viewCount: number;
  playCount: number;
  popularityScore: number;
  isPublished: boolean;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  category?: Category;
}

export interface Favorite {
  id: string;
  userId: string;
  gameId: string;
  createdAt: string;
  game?: Game;
}

export interface GameHistory {
  id: string;
  userId: string;
  gameId: string;
  playedSeconds: number;
  bestScore: number;
  lastScore: number;
  playCount: number;
  lastPlayedAt: string;
  createdAt: string;
  game?: Game;
}

export interface PlayerStats {
  totalSessions: number;
  totalPlayedSeconds: number;
  uniqueGamesPlayed: number;
}

export interface GameFilter {
  categorySlug?: string;
  search?: string;
  sourceType?: GameSourceType;
  limit?: number;
  offset?: number;
}

export interface DatabaseHealthStatus {
  connected: boolean;
  mode: "cloud" | "fallback_local";
  latencyMs: number;
  message: string;
}

export interface EngineInputPayload {
  task: "ping" | "rank" | "recommend";
  items?: Array<{
    id: string;
    views: number;
    plays: number;
    duration: number;
  }>;
}

export interface EngineOutputPayload {
  status: "ok" | "error";
  task: string;
  engine_version: string;
  message?: string;
  data?: unknown;
}

// --- Phase 1: Competitive Foundation Types ---

export type PlayerTierId =
  | "rookie"
  | "bronze"
  | "silver"
  | "gold"
  | "platinum"
  | "diamond"
  | "master"
  | "grandmaster";

export type ScoreVerificationStatus = "verified" | "unverified";
export type ScoreSubmissionSource = "iframe_postmessage" | "server_authoritative";
export type XpTransactionReason =
  | "activity_session"
  | "verified_score_bonus"
  | "first_game_bonus"
  | "adjustment";

export interface PlayerTierInfo {
  id: PlayerTierId;
  label: string;
  minXp: number;
  nextTierMinXp: number | null;
  progressPercent: number;
  xpToNextTier: number;
}

export interface GlobalLeaderboardEntry {
  userId: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  totalXp: number;
  totalPoints: number;
  verifiedPoints: number;
  gamesPlayed: number;
  level: number;
  tier: PlayerTierId;
  globalRank: number;
  lastActivityAt: string | null;
}

export interface GameLeaderboardEntry {
  gameId: string;
  gameSlug: string;
  gameTitle: string;
  userId: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  bestScore: number;
  bestDurationSeconds: number;
  verificationStatus: ScoreVerificationStatus;
  attempts: number;
  achievedAt: string;
  gameRank: number;
}

export interface XpTransaction {
  id: string;
  userId: string;
  gameId: string | null;
  scoreId: string | null;
  amount: number;
  reason: XpTransactionReason;
  idempotencyKey: string;
  createdAt: string;
}

export interface PlayerCompetitiveSummary {
  userId: string;
  globalRank: number | null;
  totalPlayers: number;
  totalXp: number;
  totalPoints: number;
  verifiedPoints: number;
  gamesPlayed: number;
  tier: PlayerTierInfo;
  gameRankings: Array<{
    gameId: string;
    gameSlug: string;
    gameTitle: string;
    bestScore: number;
    gameRank: number;
    attempts: number;
    verificationStatus: ScoreVerificationStatus;
    achievedAt: string;
  }>;
  recentXpTransactions: XpTransaction[];
}

export interface ScoreSubmissionResponse {
  ok: boolean;
  status:
    | "accepted_verified"
    | "accepted_unverified"
    | "duplicate"
    | "rejected"
    | "rate_limited"
    | "service_unavailable";
  scoreId?: string;
  verificationStatus?: ScoreVerificationStatus;
  xpAwarded: number;
  totalXp?: number;
  totalPoints?: number;
  level?: number;
  leveledUp?: boolean;
  unlockedAchievements?: string[];
  tier?: PlayerTierId;
  isNewBest?: boolean;
  message: string;
}
