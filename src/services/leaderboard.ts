import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { computePlayerTier, GAME_VALIDATION_RULES } from "@/lib/competitive";
import { computePlayerLevel } from "@/lib/progression";
import {
  GameLeaderboardEntry,
  GlobalLeaderboardEntry,
  PlayerCompetitiveSummary,
  PlayerTierId,
  ScoreSubmissionResponse,
  XpTransaction,
} from "@/types";

export type GlobalLeaderboardSort = "xp" | "points" | "games";

export interface GlobalLeaderboardResult {
  entries: GlobalLeaderboardEntry[];
  total: number;
  page: number;
  pageSize: number;
  currentUserEntry: GlobalLeaderboardEntry | null;
  source: "cloud" | "unavailable";
}

export interface GameLeaderboardResult {
  gameSlug: string;
  entries: GameLeaderboardEntry[];
  total: number;
  page: number;
  pageSize: number;
  currentUserEntry: GameLeaderboardEntry | null;
  source: "cloud" | "unavailable";
}

function isRelationMissing(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return (
    err.code === "42P01" ||
    err.code === "PGRST205" ||
    /does not exist|Could not find the table/i.test(err.message || "")
  );
}

function mapGlobalRow(row: Record<string, unknown>): GlobalLeaderboardEntry {
  const totalXp = Number(row.total_xp || 0);
  return {
    userId: String(row.user_id),
    username: (row.username as string | null) ?? null,
    displayName: (row.display_name as string | null) ?? null,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    totalXp,
    totalPoints: Number(row.total_points || 0),
    verifiedPoints: Number(row.verified_points || 0),
    gamesPlayed: Number(row.games_played || 0),
    level: Number(row.level || computePlayerLevel(totalXp).level),
    tier: ((row.tier as PlayerTierId) || computePlayerTier(totalXp).id) as PlayerTierId,
    globalRank: Number(row.global_rank || 1),
    lastActivityAt: (row.last_activity_at as string | null) ?? null,
  };
}

function mapGameRow(row: Record<string, unknown>): GameLeaderboardEntry {
  return {
    gameId: String(row.game_id),
    gameSlug: String(row.game_slug),
    gameTitle: String(row.game_title),
    userId: String(row.user_id),
    username: (row.username as string | null) ?? null,
    displayName: (row.display_name as string | null) ?? null,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    bestScore: Number(row.best_score || 0),
    bestDurationSeconds: Number(row.best_duration_seconds || 0),
    verificationStatus:
      row.verification_status === "verified" ? "verified" : "unverified",
    attempts: Number(row.attempts || 1),
    achievedAt: String(row.achieved_at),
    gameRank: Number(row.game_rank || 1),
  };
}

export async function getGlobalLeaderboard(options?: {
  sortBy?: GlobalLeaderboardSort;
  page?: number;
  pageSize?: number;
  currentUserId?: string | null;
}): Promise<GlobalLeaderboardResult> {
  const sortBy = options?.sortBy ?? "xp";
  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const pageSize = Math.max(1, Math.min(50, Math.floor(options?.pageSize ?? 15)));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (!isSupabaseConfigured()) {
    return {
      entries: [],
      total: 0,
      page,
      pageSize,
      currentUserEntry: null,
      source: "unavailable",
    };
  }

  const supabase = getSupabaseBrowserClient();
  const orderCol =
    sortBy === "points"
      ? "total_points"
      : sortBy === "games"
      ? "games_played"
      : "total_xp";

  const { data, count, error } = await supabase
    .from("global_leaderboard_view")
    .select("*", { count: "exact" })
    .order(orderCol, { ascending: false })
    .order("total_xp", { ascending: false })
    .order("joined_at", { ascending: true })
    .range(from, to)
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    if (isRelationMissing(error)) {
      return {
        entries: [],
        total: 0,
        page,
        pageSize,
        currentUserEntry: null,
        source: "unavailable",
      };
    }
    throw new Error(`Gagal memuat papan peringkat global: ${error.message}`);
  }

  const entries = (data || []).map((r) => mapGlobalRow(r as Record<string, unknown>));

  let currentUserEntry: GlobalLeaderboardEntry | null = null;
  if (options?.currentUserId) {
    const inPage = entries.find((e) => e.userId === options.currentUserId);
    if (inPage) {
      currentUserEntry = inPage;
    } else {
      const { data: meRow } = await supabase
        .from("global_leaderboard_view")
        .select("*")
        .eq("user_id", options.currentUserId)
        .abortSignal(AbortSignal.timeout(5000))
        .maybeSingle();
      if (meRow) {
        currentUserEntry = mapGlobalRow(meRow as Record<string, unknown>);
      }
    }
  }

  return {
    entries,
    total: count ?? entries.length,
    page,
    pageSize,
    currentUserEntry,
    source: "cloud",
  };
}

export async function getGameLeaderboard(
  gameSlug: string,
  options?: {
    page?: number;
    pageSize?: number;
    currentUserId?: string | null;
  }
): Promise<GameLeaderboardResult> {
  const page = Math.max(1, Math.floor(options?.page ?? 1));
  const pageSize = Math.max(1, Math.min(50, Math.floor(options?.pageSize ?? 15)));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  if (!GAME_VALIDATION_RULES[gameSlug] || !isSupabaseConfigured()) {
    return {
      gameSlug,
      entries: [],
      total: 0,
      page,
      pageSize,
      currentUserEntry: null,
      source: "unavailable",
    };
  }

  const supabase = getSupabaseBrowserClient();
  const { data, count, error } = await supabase
    .from("game_leaderboard_view")
    .select("*", { count: "exact" })
    .eq("game_slug", gameSlug)
    .order("game_rank", { ascending: true })
    .order("achieved_at", { ascending: true })
    .range(from, to)
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    if (isRelationMissing(error)) {
      return {
        gameSlug,
        entries: [],
        total: 0,
        page,
        pageSize,
        currentUserEntry: null,
        source: "unavailable",
      };
    }
    throw new Error(`Gagal memuat peringkat ${gameSlug}: ${error.message}`);
  }

  const entries = (data || []).map((r) => mapGameRow(r as Record<string, unknown>));

  let currentUserEntry: GameLeaderboardEntry | null = null;
  if (options?.currentUserId) {
    const inPage = entries.find((e) => e.userId === options.currentUserId);
    if (inPage) {
      currentUserEntry = inPage;
    } else {
      const { data: meRow } = await supabase
        .from("game_leaderboard_view")
        .select("*")
        .eq("game_slug", gameSlug)
        .eq("user_id", options.currentUserId)
        .abortSignal(AbortSignal.timeout(5000))
        .maybeSingle();
      if (meRow) {
        currentUserEntry = mapGameRow(meRow as Record<string, unknown>);
      }
    }
  }

  return {
    gameSlug,
    entries,
    total: count ?? entries.length,
    page,
    pageSize,
    currentUserEntry,
    source: "cloud",
  };
}

export async function getPlayerCompetitiveSummary(
  userId: string
): Promise<PlayerCompetitiveSummary> {
  const empty: PlayerCompetitiveSummary = {
    userId,
    globalRank: null,
    totalPlayers: 0,
    totalXp: 0,
    totalPoints: 0,
    verifiedPoints: 0,
    gamesPlayed: 0,
    tier: computePlayerTier(0),
    gameRankings: [],
    recentXpTransactions: [],
  };

  if (!isSupabaseConfigured()) {
    return empty;
  }

  const supabase = getSupabaseBrowserClient();

  const [globalRes, countRes, gamesRes, xpRes] = await Promise.all([
    supabase
      .from("global_leaderboard_view")
      .select("*")
      .eq("user_id", userId)
      .abortSignal(AbortSignal.timeout(5000))
      .maybeSingle(),
    supabase
      .from("global_leaderboard_view")
      .select("user_id", { count: "exact", head: true })
      .abortSignal(AbortSignal.timeout(5000)),
    supabase
      .from("game_leaderboard_view")
      .select("*")
      .eq("user_id", userId)
      .order("best_score", { ascending: false })
      .abortSignal(AbortSignal.timeout(5000)),
    supabase
      .from("xp_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10)
      .abortSignal(AbortSignal.timeout(5000)),
  ]);

  if (isRelationMissing(globalRes.error) || isRelationMissing(gamesRes.error)) {
    return empty;
  }

  const me = globalRes.data ? mapGlobalRow(globalRes.data as Record<string, unknown>) : null;
  const totalXp = me?.totalXp ?? 0;

  const gameRankings = (gamesRes.data || []).map((row) => {
    const mapped = mapGameRow(row as Record<string, unknown>);
    return {
      gameId: mapped.gameId,
      gameSlug: mapped.gameSlug,
      gameTitle: mapped.gameTitle,
      bestScore: mapped.bestScore,
      gameRank: mapped.gameRank,
      attempts: mapped.attempts,
      verificationStatus: mapped.verificationStatus,
      achievedAt: mapped.achievedAt,
    };
  });

  const recentXpTransactions: XpTransaction[] = (xpRes.data || []).map((row) => ({
    id: String(row.id),
    userId: String(row.user_id),
    gameId: row.game_id ? String(row.game_id) : null,
    scoreId: row.score_id ? String(row.score_id) : null,
    amount: Number(row.amount || 0),
    reason: row.reason as XpTransaction["reason"],
    idempotencyKey: String(row.idempotency_key),
    createdAt: String(row.created_at),
  }));

  return {
    userId,
    globalRank: me?.globalRank ?? null,
    totalPlayers: countRes.count ?? (me ? 1 : 0),
    totalXp,
    totalPoints: me?.totalPoints ?? 0,
    verifiedPoints: me?.verifiedPoints ?? 0,
    gamesPlayed: me?.gamesPlayed ?? 0,
    tier: computePlayerTier(totalXp),
    gameRankings,
    recentXpTransactions,
  };
}

export async function requestGameSessionToken(
  gameSlug: string
): Promise<{ sessionId: string; sessionToken: string } | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return null;

    const res = await fetch("/api/scores/session", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ gameSlug }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.ok && data.sessionToken && data.sessionId) {
      return { sessionId: data.sessionId, sessionToken: data.sessionToken };
    }
    return null;
  } catch {
    return null;
  }
}

export async function submitCompetitiveScoreClient(params: {
  gameSlug: string;
  score: number;
  durationSeconds: number;
  sessionId: string;
  sessionToken?: string | null;
}): Promise<ScoreSubmissionResponse | null> {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return null;

    const idempotencyKey = `${params.gameSlug}:${params.sessionId}`.slice(0, 128);

    const res = await fetch("/api/scores/submit", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({
        gameSlug: params.gameSlug,
        score: Math.max(0, Math.floor(params.score)),
        durationSeconds: Math.max(1, Math.floor(params.durationSeconds)),
        sessionId: params.sessionId,
        idempotencyKey,
        submissionSource: "iframe_postmessage",
        ...(params.sessionToken ? { sessionToken: params.sessionToken } : {}),
      }),
    });

    const data = (await res.json()) as ScoreSubmissionResponse;
    return data;
  } catch {
    return null;
  }
}

