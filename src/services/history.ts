import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Game, GameHistory, PlayerStats } from "../types";
import { getGameById } from "./games";

interface LocalHistoryRecord {
  playedSeconds: number;
  bestScore: number;
  lastScore: number;
  playCount: number;
  lastPlayedAt: string;
  createdAt: string;
}

const localHistoryStore = new Map<string, Map<string, LocalHistoryRecord>>();
const localRecordedSessionIds = new Set<string>();

export function sanitizeDuration(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.max(0, Math.min(86400, Math.floor(seconds)));
}

export function sanitizeScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  return Math.max(0, Math.min(10_000_000, Math.floor(score)));
}

export function sanitizeSessionId(sessionId?: string): string | null {
  if (typeof sessionId !== "string") return null;
  const trimmed = sessionId.trim().slice(0, 128);
  return trimmed.length > 0 ? trimmed : null;
}

export function computePlayerStats(history: GameHistory[]): PlayerStats {
  return history.reduce<PlayerStats>(
    (acc, item) => ({
      totalSessions: acc.totalSessions + (item.playCount || 1),
      totalPlayedSeconds: acc.totalPlayedSeconds + (item.playedSeconds || 0),
      uniqueGamesPlayed: acc.uniqueGamesPlayed + 1,
    }),
    { totalSessions: 0, totalPlayedSeconds: 0, uniqueGamesPlayed: 0 }
  );
}

export async function recordPlayHistory(
  userId: string,
  gameId: string,
  durationSeconds: number,
  score = 0,
  sessionId?: string
): Promise<boolean> {
  const cleanSeconds = sanitizeDuration(durationSeconds);
  const cleanScore = sanitizeScore(score);
  const cleanSessionId = sanitizeSessionId(sessionId);
  const nowIso = new Date().toISOString();

  if (!isSupabaseConfigured()) {
    if (cleanSessionId) {
      const scopedKey = `${userId}:${cleanSessionId}`;
      if (localRecordedSessionIds.has(scopedKey)) {
        return false; // Duplicate session submission prevented
      }
      localRecordedSessionIds.add(scopedKey);
    }

    if (!localHistoryStore.has(userId)) {
      localHistoryStore.set(userId, new Map());
    }
    const userMap = localHistoryStore.get(userId)!;
    const prev = userMap.get(gameId);
    userMap.set(gameId, {
      playedSeconds: (prev?.playedSeconds || 0) + cleanSeconds,
      bestScore: Math.max(prev?.bestScore || 0, cleanScore),
      lastScore: cleanScore,
      playCount: (prev?.playCount || 0) + 1,
      lastPlayedAt: nowIso,
      createdAt: prev?.createdAt || nowIso,
    });
    return true;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Anda harus masuk untuk menyimpan riwayat bermain.");
  }

  // Atomic PostgreSQL RPC bound strictly to auth.uid() (never trusts client userId)
  const { data, error } = await supabase
    .rpc("record_game_session", {
      p_game_id: gameId,
      p_duration_seconds: cleanSeconds,
      p_score: cleanScore,
      p_session_id: cleanSessionId,
    })
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    throw new Error(`Gagal menyimpan riwayat bermain: ${error.message}`);
  }
  return Boolean(data);
}

export async function getPlayHistory(
  userId: string,
  limit = 20
): Promise<GameHistory[]> {
  const sanitizedLimit = Math.max(1, Math.min(100, Math.floor(limit || 20)));

  if (!isSupabaseConfigured()) {
    const userHistory = localHistoryStore.get(userId) || new Map();
    const records: GameHistory[] = [];
    for (const [gameId, rec] of userHistory.entries()) {
      const game = await getGameById(gameId);
      records.push({
        id: `local-hist-${gameId}`,
        userId,
        gameId,
        playedSeconds: rec.playedSeconds,
        bestScore: rec.bestScore,
        lastScore: rec.lastScore,
        playCount: rec.playCount,
        lastPlayedAt: rec.lastPlayedAt,
        createdAt: rec.createdAt,
        game: game || undefined,
      });
    }
    return records
      .sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt))
      .slice(0, sanitizedLimit);
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("game_history")
    .select("*, games(*, categories(*))")
    .eq("user_id", user.id)
    .order("last_played_at", { ascending: false })
    .limit(sanitizedLimit)
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    throw new Error(`Gagal memuat riwayat bermain: ${error.message}`);
  }

  return (data || []).map((row) => {
    const rawCat = row.games?.categories;
    const cat = Array.isArray(rawCat) ? rawCat[0] : rawCat;
    return {
      id: row.id,
      userId: row.user_id,
      gameId: row.game_id,
      playedSeconds: Number(row.played_seconds || 0),
      bestScore: Number(row.best_score || 0),
      lastScore: Number(row.last_score || 0),
      playCount: Number(row.play_count || 1),
      lastPlayedAt: row.last_played_at,
      createdAt: row.created_at,
      game: row.games
        ? ({
            id: row.games.id,
            title: row.games.title,
            slug: row.games.slug,
            description: row.games.description,
            categoryId: row.games.category_id,
            sourceType: row.games.source_type,
            playUrl: row.games.play_url,
            embedAllowed: row.games.embed_allowed,
            thumbnailUrl: row.games.thumbnail_url,
            bannerUrl: row.games.banner_url,
            author: row.games.author,
            license: row.games.license,
            sourceCodeUrl: row.games.source_code_url,
            viewCount: Number(row.games.view_count),
            playCount: Number(row.games.play_count),
            popularityScore: Number(row.games.popularity_score),
            isPublished: row.games.is_published,
            metadata: row.games.metadata || {},
            createdAt: row.games.created_at,
            updatedAt: row.games.updated_at,
            category: cat
              ? {
                  id: cat.id,
                  name: cat.name,
                  slug: cat.slug,
                  description: cat.description,
                  icon: cat.icon,
                  createdAt: cat.created_at,
                  updatedAt: cat.updated_at,
                }
              : undefined,
          } as Game)
        : undefined,
    };
  });
}
