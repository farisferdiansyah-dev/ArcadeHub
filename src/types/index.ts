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
