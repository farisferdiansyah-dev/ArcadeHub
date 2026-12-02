import crypto from "node:crypto";
import {
  GameLeaderboardEntry,
  GlobalLeaderboardEntry,
  PlayerCompetitiveSummary,
  ScoreSubmissionSource,
  ScoreVerificationStatus,
  XpTransaction,
  XpTransactionReason,
} from "@/types";
import { computePlayerTier, GAME_VALIDATION_RULES } from "@/lib/competitive";
import { computePlayerLevel } from "@/lib/progression";

interface StoredProfile {
  userId: string;
  username: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  joinedAt: string;
}

interface StoredScore {
  id: string;
  userId: string;
  gameId: string;
  gameSlug: string;
  score: number;
  durationSeconds: number;
  verificationStatus: ScoreVerificationStatus;
  submissionSource: ScoreSubmissionSource;
  idempotencyKey: string;
  sessionId: string;
  xpAwarded: number;
  createdAt: string;
}

interface StoredPlayerStat {
  userId: string;
  totalXp: number;
  totalPoints: number;
  verifiedPoints: number;
  gamesPlayed: number;
  lastActivityAt: string | null;
}

const profilesMap = new Map<string, StoredProfile>();
const statsMap = new Map<string, StoredPlayerStat>();
const scoresList: StoredScore[] = [];
const scoreIdempotencySet = new Set<string>();
const xpTransactionsList: XpTransaction[] = [];

export function upsertLocalCompetitiveProfile(profile: StoredProfile): void {
  const existing = profilesMap.get(profile.userId);
  profilesMap.set(profile.userId, {
    userId: profile.userId,
    username: profile.username ?? existing?.username ?? null,
    displayName: profile.displayName ?? existing?.displayName ?? null,
    avatarUrl: profile.avatarUrl ?? existing?.avatarUrl ?? null,
    joinedAt: existing?.joinedAt ?? profile.joinedAt,
  });
}

export function submitLocalCompetitiveScore(params: {
  userId: string;
  username?: string | null;
  displayName?: string | null;
  avatarUrl?: string | null;
  gameId: string;
  gameSlug: string;
  score: number;
  durationSeconds: number;
  verificationStatus: ScoreVerificationStatus;
  submissionSource: ScoreSubmissionSource;
  idempotencyKey: string;
  sessionId: string;
  xpAwarded: number;
  xpReason: XpTransactionReason;
}): {
  status: "accepted_verified" | "accepted_unverified" | "duplicate";
  scoreId?: string;
  xpAwarded: number;
  totalXp: number;
  totalPoints: number;
  verifiedPoints: number;
  gamesPlayed: number;
  isNewBest: boolean;
} {
  const nowIso = new Date().toISOString();
  upsertLocalCompetitiveProfile({
    userId: params.userId,
    username: params.username ?? null,
    displayName: params.displayName ?? null,
    avatarUrl: params.avatarUrl ?? null,
    joinedAt: nowIso,
  });

  const scopedKey = `${params.userId}:${params.idempotencyKey}`;
  if (scoreIdempotencySet.has(scopedKey)) {
    const existing = statsMap.get(params.userId);
    return {
      status: "duplicate",
      xpAwarded: 0,
      totalXp: existing?.totalXp ?? 0,
      totalPoints: existing?.totalPoints ?? 0,
      verifiedPoints: existing?.verifiedPoints ?? 0,
      gamesPlayed: existing?.gamesPlayed ?? 0,
      isNewBest: false,
    };
  }

  scoreIdempotencySet.add(scopedKey);

  const prevBest = scoresList
    .filter((s) => s.userId === params.userId && s.gameId === params.gameId)
    .reduce((max, s) => Math.max(max, s.score), 0);

  const scoreId = crypto.randomUUID();
  scoresList.push({
    id: scoreId,
    userId: params.userId,
    gameId: params.gameId,
    gameSlug: params.gameSlug,
    score: params.score,
    durationSeconds: params.durationSeconds,
    verificationStatus: params.verificationStatus,
    submissionSource: params.submissionSource,
    idempotencyKey: params.idempotencyKey,
    sessionId: params.sessionId,
    xpAwarded: params.xpAwarded,
    createdAt: nowIso,
  });

  if (params.xpAwarded > 0) {
    xpTransactionsList.unshift({
      id: crypto.randomUUID(),
      userId: params.userId,
      gameId: params.gameId,
      scoreId,
      amount: params.xpAwarded,
      reason: params.xpReason,
      idempotencyKey: params.idempotencyKey,
      createdAt: nowIso,
    });
  }

  // Recompute aggregate best scores per game
  const bestAllByGame = new Map<string, number>();
  const bestVerifiedByGame = new Map<string, number>();
  for (const s of scoresList) {
    if (s.userId !== params.userId) continue;
    bestAllByGame.set(s.gameId, Math.max(bestAllByGame.get(s.gameId) ?? 0, s.score));
    if (s.verificationStatus === "verified") {
      bestVerifiedByGame.set(s.gameId, Math.max(bestVerifiedByGame.get(s.gameId) ?? 0, s.score));
    }
  }
  const totalPoints = Array.from(bestAllByGame.values()).reduce((a, b) => a + b, 0);
  const verifiedPoints = Array.from(bestVerifiedByGame.values()).reduce((a, b) => a + b, 0);

  const prevStat = statsMap.get(params.userId);
  const nextStat: StoredPlayerStat = {
    userId: params.userId,
    totalXp: (prevStat?.totalXp ?? 0) + params.xpAwarded,
    totalPoints,
    verifiedPoints,
    gamesPlayed: (prevStat?.gamesPlayed ?? 0) + 1,
    lastActivityAt: nowIso,
  };
  statsMap.set(params.userId, nextStat);

  return {
    status: params.verificationStatus === "verified" ? "accepted_verified" : "accepted_unverified",
    scoreId,
    xpAwarded: params.xpAwarded,
    totalXp: nextStat.totalXp,
    totalPoints: nextStat.totalPoints,
    verifiedPoints: nextStat.verifiedPoints,
    gamesPlayed: nextStat.gamesPlayed,
    isNewBest: params.score > prevBest,
  };
}

export function getLocalGlobalLeaderboard(options?: {
  sortBy?: "xp" | "points" | "games";
  page?: number;
  pageSize?: number;
}): { entries: GlobalLeaderboardEntry[]; total: number } {
  const sortBy = options?.sortBy ?? "xp";
  const page = Math.max(1, options?.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, options?.pageSize ?? 20));

  const combined = Array.from(profilesMap.values()).map((p) => {
    const st = statsMap.get(p.userId);
    const totalXp = st?.totalXp ?? 0;
    return {
      userId: p.userId,
      username: p.username,
      displayName: p.displayName,
      avatarUrl: p.avatarUrl,
      totalXp,
      totalPoints: st?.totalPoints ?? 0,
      verifiedPoints: st?.verifiedPoints ?? 0,
      gamesPlayed: st?.gamesPlayed ?? 0,
      tier: computePlayerTier(totalXp).id,
      lastActivityAt: st?.lastActivityAt ?? null,
      joinedAt: p.joinedAt,
    };
  });

  combined.sort((a, b) => {
    if (sortBy === "points") {
      return (
        b.totalPoints - a.totalPoints ||
        b.totalXp - a.totalXp ||
        a.joinedAt.localeCompare(b.joinedAt)
      );
    }
    if (sortBy === "games") {
      return (
        b.gamesPlayed - a.gamesPlayed ||
        b.totalXp - a.totalXp ||
        a.joinedAt.localeCompare(b.joinedAt)
      );
    }
    return (
      b.totalXp - a.totalXp ||
      b.totalPoints - a.totalPoints ||
      b.gamesPlayed - a.gamesPlayed ||
      a.joinedAt.localeCompare(b.joinedAt)
    );
  });

  // Consistent DENSE_RANK tie-breaking
  let currentRank = 0;
  let prevKey = "";
  const ranked: GlobalLeaderboardEntry[] = combined.map((item) => {
    const key =
      sortBy === "points"
        ? `${item.totalPoints}:${item.totalXp}`
        : sortBy === "games"
        ? `${item.gamesPlayed}:${item.totalXp}`
        : `${item.totalXp}:${item.totalPoints}:${item.gamesPlayed}`;
    if (key !== prevKey) {
      currentRank += 1;
      prevKey = key;
    }
    return {
      userId: item.userId,
      username: item.username,
      displayName: item.displayName,
      avatarUrl: item.avatarUrl,
      totalXp: item.totalXp,
      totalPoints: item.totalPoints,
      verifiedPoints: item.verifiedPoints,
      gamesPlayed: item.gamesPlayed,
      level: computePlayerLevel(item.totalXp).level,
      tier: item.tier,
      globalRank: currentRank,
      lastActivityAt: item.lastActivityAt,
    };
  });

  const start = (page - 1) * pageSize;
  return {
    entries: ranked.slice(start, start + pageSize),
    total: ranked.length,
  };
}

export function getLocalGameLeaderboard(
  gameSlug: string,
  options?: { page?: number; pageSize?: number }
): { entries: GameLeaderboardEntry[]; total: number } {
  const rule = GAME_VALIDATION_RULES[gameSlug];
  if (!rule) return { entries: [], total: 0 };

  const page = Math.max(1, options?.page ?? 1);
  const pageSize = Math.max(1, Math.min(50, options?.pageSize ?? 20));

  const byUser = new Map<string, { best: StoredScore; attempts: number }>();
  for (const s of scoresList) {
    if (s.gameSlug !== gameSlug) continue;
    const prev = byUser.get(s.userId);
    if (!prev) {
      byUser.set(s.userId, { best: s, attempts: 1 });
    } else {
      prev.attempts += 1;
      if (
        s.score > prev.best.score ||
        (s.score === prev.best.score && s.createdAt < prev.best.createdAt)
      ) {
        prev.best = s;
      }
    }
  }

  const list = Array.from(byUser.values()).sort(
    (a, b) => b.best.score - a.best.score || a.best.createdAt.localeCompare(b.best.createdAt)
  );

  let currentRank = 0;
  let prevScore: number | null = null;
  const ranked: GameLeaderboardEntry[] = list.map((item) => {
    if (item.best.score !== prevScore) {
      currentRank += 1;
      prevScore = item.best.score;
    }
    const prof = profilesMap.get(item.best.userId);
    return {
      gameId: rule.gameId,
      gameSlug: rule.slug,
      gameTitle: rule.title,
      userId: item.best.userId,
      username: prof?.username ?? null,
      displayName: prof?.displayName ?? null,
      avatarUrl: prof?.avatarUrl ?? null,
      bestScore: item.best.score,
      bestDurationSeconds: item.best.durationSeconds,
      verificationStatus: item.best.verificationStatus,
      attempts: item.attempts,
      achievedAt: item.best.createdAt,
      gameRank: currentRank,
    };
  });

  const start = (page - 1) * pageSize;
  return {
    entries: ranked.slice(start, start + pageSize),
    total: ranked.length,
  };
}

export function getLocalPlayerSummary(userId: string): PlayerCompetitiveSummary {
  const { entries: allGlobal, total } = getLocalGlobalLeaderboard({ page: 1, pageSize: 500 });
  const me = allGlobal.find((e) => e.userId === userId);
  const totalXp = me?.totalXp ?? 0;

  const gameRankings: PlayerCompetitiveSummary["gameRankings"] = [];
  for (const slug of Object.keys(GAME_VALIDATION_RULES)) {
    const { entries } = getLocalGameLeaderboard(slug, { page: 1, pageSize: 500 });
    const myGame = entries.find((e) => e.userId === userId);
    if (myGame) {
      gameRankings.push({
        gameId: myGame.gameId,
        gameSlug: myGame.gameSlug,
        gameTitle: myGame.gameTitle,
        bestScore: myGame.bestScore,
        gameRank: myGame.gameRank,
        attempts: myGame.attempts,
        verificationStatus: myGame.verificationStatus,
        achievedAt: myGame.achievedAt,
      });
    }
  }

  return {
    userId,
    globalRank: me?.globalRank ?? null,
    totalPlayers: total,
    totalXp,
    totalPoints: me?.totalPoints ?? 0,
    verifiedPoints: me?.verifiedPoints ?? 0,
    gamesPlayed: me?.gamesPlayed ?? 0,
    tier: computePlayerTier(totalXp),
    gameRankings,
    recentXpTransactions: xpTransactionsList.filter((t) => t.userId === userId).slice(0, 10),
  };
}

export function resetLocalCompetitiveStoreForTesting(): void {
  profilesMap.clear();
  statsMap.clear();
  scoresList.length = 0;
  scoreIdempotencySet.clear();
  xpTransactionsList.length = 0;
}

