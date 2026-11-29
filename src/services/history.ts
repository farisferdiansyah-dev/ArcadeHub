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
const localRecordedSessionIds = new Map<string, Set<string>>();
const HISTORY_STORAGE_PREFIX = "arcadehub:v2:history:";
const SESSIONS_STORAGE_PREFIX = "arcadehub:v2:history-sessions:";

function hasLocalStorage(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function readLocalHistoryMap(userId: string): Map<string, LocalHistoryRecord> {
  const merged = new Map<string, LocalHistoryRecord>(localHistoryStore.get(userId) || []);
  if (hasLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(`${HISTORY_STORAGE_PREFIX}${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, LocalHistoryRecord>;
        if (parsed && typeof parsed === "object") {
          for (const [gameId, rec] of Object.entries(parsed)) {
            if (!merged.has(gameId) && rec && typeof rec.playCount === "number") {
              merged.set(gameId, rec);
            }
          }
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  localHistoryStore.set(userId, merged);
  return merged;
}

function writeLocalHistoryMap(userId: string, map: Map<string, LocalHistoryRecord>): void {
  const copy = new Map(map);
  localHistoryStore.set(userId, copy);
  if (hasLocalStorage()) {
    try {
      if (copy.size === 0) {
        window.localStorage.removeItem(`${HISTORY_STORAGE_PREFIX}${userId}`);
      } else {
        const obj: Record<string, LocalHistoryRecord> = {};
        for (const [k, v] of copy.entries()) obj[k] = v;
        window.localStorage.setItem(`${HISTORY_STORAGE_PREFIX}${userId}`, JSON.stringify(obj));
      }
    } catch {
      // Ignore storage quota errors
    }
  }
}

function readLocalSessionIds(userId: string): Set<string> {
  const merged = new Set<string>(localRecordedSessionIds.get(userId) || []);
  if (hasLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(`${SESSIONS_STORAGE_PREFIX}${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const sid of parsed) {
            if (typeof sid === "string" && sid.length > 0) merged.add(sid);
          }
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  localRecordedSessionIds.set(userId, merged);
  return merged;
}

function writeLocalSessionIds(userId: string, sessions: Set<string>): void {
  const arr = Array.from(sessions).slice(-200);
  const capped = new Set(arr);
  localRecordedSessionIds.set(userId, capped);
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(`${SESSIONS_STORAGE_PREFIX}${userId}`, JSON.stringify(arr));
    } catch {
      // Ignore storage quota errors
    }
  }
}

function recordLocalHistoryEntry(
  userId: string,
  gameId: string,
  cleanSeconds: number,
  cleanScore: number,
  cleanSessionId: string | null,
  nowIso: string
): boolean {
  if (cleanSessionId) {
    const sessions = readLocalSessionIds(userId);
    if (sessions.has(cleanSessionId)) {
      return false; // Duplicate session submission prevented
    }
    sessions.add(cleanSessionId);
    writeLocalSessionIds(userId, sessions);
  }

  const userMap = readLocalHistoryMap(userId);
  const prev = userMap.get(gameId);
  userMap.set(gameId, {
    playedSeconds: (prev?.playedSeconds || 0) + cleanSeconds,
    bestScore: Math.max(prev?.bestScore || 0, cleanScore),
    lastScore: cleanScore,
    playCount: (prev?.playCount || 0) + 1,
    lastPlayedAt: nowIso,
    createdAt: prev?.createdAt || nowIso,
  });
  writeLocalHistoryMap(userId, userMap);
  return true;
}

export function clearLocalHistoryStore(userId?: string): void {
  if (userId) {
    localHistoryStore.delete(userId);
    localRecordedSessionIds.delete(userId);
    if (hasLocalStorage()) {
      try {
        window.localStorage.removeItem(`${HISTORY_STORAGE_PREFIX}${userId}`);
        window.localStorage.removeItem(`${SESSIONS_STORAGE_PREFIX}${userId}`);
      } catch {
        // Ignore
      }
    }
    return;
  }
  if (hasLocalStorage()) {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && (k.startsWith(HISTORY_STORAGE_PREFIX) || k.startsWith(SESSIONS_STORAGE_PREFIX))) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  }
  localHistoryStore.clear();
  localRecordedSessionIds.clear();
}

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
    return recordLocalHistoryEntry(
      userId,
      gameId,
      cleanSeconds,
      cleanScore,
      cleanSessionId,
      nowIso
    );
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
    // 23503 = foreign_key_violation for registry games not yet seeded into Cloud public.games
    if (error.code === "23503") {
      return recordLocalHistoryEntry(
        user.id,
        gameId,
        cleanSeconds,
        cleanScore,
        cleanSessionId,
        nowIso
      );
    }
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
    const userHistory = readLocalHistoryMap(userId);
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

  const cloudRecords: GameHistory[] = (data || []).map((row) => {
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

  // Merge user-scoped local fallback records (for registry games not yet seeded in Cloud)
  const seenGameIds = new Set(cloudRecords.map((r) => r.gameId));
  const localMap = readLocalHistoryMap(user.id);
  for (const [gameId, rec] of localMap.entries()) {
    if (seenGameIds.has(gameId)) continue;
    const game = await getGameById(gameId);
    seenGameIds.add(gameId);
    cloudRecords.push({
      id: `local-hist-${gameId}`,
      userId: user.id,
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

  return cloudRecords
    .sort((a, b) => b.lastPlayedAt.localeCompare(a.lastPlayedAt))
    .slice(0, sanitizedLimit);
}
