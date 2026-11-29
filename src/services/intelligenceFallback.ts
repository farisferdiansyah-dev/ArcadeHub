export interface IntelligenceHistoryInput {
  game_id: string;
  slug: string;
  category_slug: string;
  play_count: number;
  best_score: number;
  last_score: number;
  played_seconds: number;
}

export interface IntelligenceCatalogInput {
  game_id: string;
  slug: string;
  category_slug: string;
}

export interface PlayerAnalyticsOutput {
  total_play_count: number;
  unique_games_played: number;
  total_played_seconds: number;
  avg_duration_per_game: number;
  avg_best_score: number;
  max_best_score: number;
  min_best_score: number;
  sorted_best_scores: number[];
  target_score_rank: number;
  most_played_game_id: string;
  top_scoring_game_id: string;
  favorite_category_slug: string;
  engagement_tier: string;
}

export interface RecommendationOutput {
  game_id: string;
  slug: string;
  category_slug: string;
  score: number;
  reason: string;
}

function normalizeCategoryMatrix(matrix: number[][]): void {
  if (matrix.length === 0) return;
  const cols = matrix[0].length;
  for (let c = 0; c < cols; c++) {
    let maxVal = 0;
    for (let r = 0; r < matrix.length; r++) {
      if (matrix[r][c] > maxVal) maxVal = matrix[r][c];
    }
    if (maxVal > 0) {
      for (let r = 0; r < matrix.length; r++) {
        matrix[r][c] /= maxVal;
      }
    }
  }
}

function binarySearchScore(sortedAsc: number[], target: number): number {
  let left = 0;
  let right = sortedAsc.length - 1;
  while (left <= right) {
    const mid = Math.floor(left + (right - left) / 2);
    if (sortedAsc[mid] === target) return mid;
    if (sortedAsc[mid] < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;
}

export function analyzePlayerFallback(
  history: IntelligenceHistoryInput[],
  favoriteCategories: string[],
  targetScore = -1
): PlayerAnalyticsOutput {
  if (!Array.isArray(history) || history.length === 0) {
    return {
      total_play_count: 0,
      unique_games_played: 0,
      total_played_seconds: 0,
      avg_duration_per_game: 0,
      avg_best_score: 0,
      max_best_score: 0,
      min_best_score: 0,
      sorted_best_scores: [],
      target_score_rank: -1,
      most_played_game_id: "",
      top_scoring_game_id: "",
      favorite_category_slug: "",
      engagement_tier: "Pemula",
    };
  }

  let totalPlayCount = 0;
  let totalPlayedSeconds = 0;
  let scoreSum = 0;
  let maxPlays = -1;
  let maxScore = -1;
  let mostPlayedGameId = "";
  let topScoringGameId = "";
  const bestScores: number[] = [];

  const catIndex = new Map<string, number>();
  const catList: string[] = [];
  const getCatIdx = (slug: string): number => {
    const existing = catIndex.get(slug);
    if (existing !== undefined) return existing;
    const idx = catList.length;
    catIndex.set(slug, idx);
    catList.push(slug);
    return idx;
  };

  for (const h of history) {
    const pc = Math.max(0, Math.trunc(Number(h.play_count) || 0));
    const bs = Math.max(0, Math.trunc(Number(h.best_score) || 0));
    const dur = Math.max(0, Math.trunc(Number(h.played_seconds) || 0));

    totalPlayCount += pc;
    totalPlayedSeconds += dur;
    scoreSum += bs;
    bestScores.push(bs);

    if (pc > maxPlays) {
      maxPlays = pc;
      mostPlayedGameId = h.game_id || "";
    }
    if (bs > maxScore) {
      maxScore = bs;
      topScoringGameId = h.game_id || "";
    }
    if (h.category_slug) getCatIdx(h.category_slug);
  }

  for (const fcat of favoriteCategories || []) {
    if (fcat) getCatIdx(fcat);
  }

  bestScores.sort((a, b) => a - b);
  const minBestScore = bestScores[0];
  const maxBestScore = bestScores[bestScores.length - 1];
  const avgBestScore = scoreSum / bestScores.length;
  const avgDurationPerGame = totalPlayedSeconds / history.length;
  const targetScoreRank =
    targetScore >= 0 ? binarySearchScore(bestScores, Math.trunc(targetScore)) : -1;

  let favoriteCategorySlug = "";
  if (catList.length > 0) {
    const matrix: number[][] = catList.map(() => [0, 0, 0]);
    for (const h of history) {
      if (!h.category_slug) continue;
      const r = catIndex.get(h.category_slug)!;
      matrix[r][0] += Math.max(0, Math.trunc(Number(h.play_count) || 0));
      matrix[r][1] += Math.max(0, Math.trunc(Number(h.played_seconds) || 0));
    }
    for (const fcat of favoriteCategories || []) {
      if (!fcat) continue;
      matrix[catIndex.get(fcat)!][2] += 1;
    }
    normalizeCategoryMatrix(matrix);

    let bestAffinity = -1;
    for (let r = 0; r < catList.length; r++) {
      const affinity = matrix[r][0] * 0.5 + matrix[r][1] * 0.3 + matrix[r][2] * 0.2;
      if (affinity > bestAffinity) {
        bestAffinity = affinity;
        favoriteCategorySlug = catList[r];
      }
    }
  }

  let engagementTier = "Kasual";
  if (totalPlayCount === 0) {
    engagementTier = "Pemula";
  } else if (totalPlayCount >= 10 || totalPlayedSeconds >= 1800) {
    engagementTier = "Kompetitif";
  } else if (totalPlayCount >= 3 || totalPlayedSeconds >= 300) {
    engagementTier = "Aktif";
  }

  return {
    total_play_count: totalPlayCount,
    unique_games_played: history.length,
    total_played_seconds: totalPlayedSeconds,
    avg_duration_per_game: avgDurationPerGame,
    avg_best_score: avgBestScore,
    max_best_score: maxBestScore,
    min_best_score: minBestScore,
    sorted_best_scores: bestScores,
    target_score_rank: targetScoreRank,
    most_played_game_id: mostPlayedGameId,
    top_scoring_game_id: topScoringGameId,
    favorite_category_slug: favoriteCategorySlug,
    engagement_tier: engagementTier,
  };
}

export function recommendGamesFallback(
  catalog: IntelligenceCatalogInput[],
  history: IntelligenceHistoryInput[],
  favoriteCategories: string[]
): RecommendationOutput[] {
  if (!Array.isArray(catalog) || catalog.length === 0) return [];

  const sortRecs = (a: RecommendationOutput, b: RecommendationOutput) => {
    if (a.score !== b.score) return b.score - a.score;
    return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
  };

  if (history.length === 0 && favoriteCategories.length === 0) {
    const seenCats = new Set<string>();
    const recs: RecommendationOutput[] = catalog.map((g) => {
      const firstInCat = !seenCats.has(g.category_slug);
      seenCats.add(g.category_slug);
      return {
        game_id: g.game_id,
        slug: g.slug,
        category_slug: g.category_slug,
        score: firstInCat ? 1.0 : 0.5,
        reason: "Rekomendasi beragam kategori untuk memulai",
      };
    });
    return recs.sort(sortRecs);
  }

  const catIndex = new Map<string, number>();
  const catList: string[] = [];
  const getCatIdx = (slug: string): number => {
    const existing = catIndex.get(slug);
    if (existing !== undefined) return existing;
    const idx = catList.length;
    catIndex.set(slug, idx);
    catList.push(slug);
    return idx;
  };

  const playedIds = new Set<string>();
  for (const h of history) {
    playedIds.add(h.game_id);
    if (h.category_slug) getCatIdx(h.category_slug);
  }
  for (const fcat of favoriteCategories) {
    if (fcat) getCatIdx(fcat);
  }
  for (const g of catalog) {
    if (g.category_slug) getCatIdx(g.category_slug);
  }

  const matrix: number[][] = catList.map(() => [0, 0, 0]);
  for (const h of history) {
    if (!h.category_slug) continue;
    const r = catIndex.get(h.category_slug)!;
    matrix[r][0] += Math.max(0, Math.trunc(Number(h.play_count) || 0));
    matrix[r][1] += Math.max(0, Math.trunc(Number(h.played_seconds) || 0));
  }
  for (const fcat of favoriteCategories) {
    if (!fcat) continue;
    matrix[catIndex.get(fcat)!][2] += 1;
  }
  normalizeCategoryMatrix(matrix);

  const catAffinity = new Map<string, number>();
  let topCat = "";
  let topAff = -1;
  for (let r = 0; r < catList.length; r++) {
    const aff = matrix[r][0] * 0.5 + matrix[r][1] * 0.3 + matrix[r][2] * 0.2;
    catAffinity.set(catList[r], aff);
    if (aff > topAff) {
      topAff = aff;
      topCat = catList[r];
    }
  }

  const recs: RecommendationOutput[] = catalog.map((g) => {
    const unplayed = !playedIds.has(g.game_id);
    const aff = catAffinity.get(g.category_slug) ?? 0;
    const novelty = unplayed ? 1.0 : 0.2;
    const score = aff * 0.45 + novelty * 0.55;

    let reason = "Sesuai dengan riwayat kategori favoritmu";
    if (unplayed && topCat && g.category_slug === topCat) {
      reason = "Cocok dengan kategori favoritmu dan belum pernah kamu coba";
    } else if (unplayed) {
      reason = "Game baru yang belum pernah kamu coba";
    }

    return {
      game_id: g.game_id,
      slug: g.slug,
      category_slug: g.category_slug,
      score,
      reason,
    };
  });

  return recs.sort(sortRecs);
}
