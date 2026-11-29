// @vitest-environment node
import { describe, it, expect, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "url";
import {
  analyzePlayer,
  recommendGames,
  setWasmLoaderForTesting,
  IntelligenceCatalogInput,
  IntelligenceHistoryInput,
} from "./intelligence";
import {
  analyzePlayerFallback,
  recommendGamesFallback,
} from "./intelligenceFallback";

const CATALOG_4: IntelligenceCatalogInput[] = [
  { game_id: "a1", slug: "2048", category_slug: "puzzle" },
  { game_id: "a2", slug: "canvas-breakout", category_slug: "arcade" },
  { game_id: "a3", slug: "chromium-dino", category_slug: "runner" },
  { game_id: "a4", slug: "retro-snake", category_slug: "classic" },
];

const GOLDEN_FIXTURES: Array<{
  name: string;
  history: IntelligenceHistoryInput[];
  favoriteCategories: string[];
  targetScore?: number;
}> = [
  { name: "empty history (cold start)", history: [], favoriteCategories: [], targetScore: 100 },
  {
    name: "single game history",
    history: [{ game_id: "a1", slug: "2048", category_slug: "puzzle", play_count: 1, best_score: 512, last_score: 512, played_seconds: 120 }],
    favoriteCategories: [],
    targetScore: 512,
  },
  {
    name: "multiple games with favorites",
    history: [
      { game_id: "a1", slug: "2048", category_slug: "puzzle", play_count: 6, best_score: 2048, last_score: 1024, played_seconds: 600 },
      { game_id: "a4", slug: "retro-snake", category_slug: "classic", play_count: 4, best_score: 180, last_score: 90, played_seconds: 240 },
    ],
    favoriteCategories: ["arcade"],
    targetScore: 2048,
  },
  {
    name: "zero scores",
    history: [
      { game_id: "a3", slug: "chromium-dino", category_slug: "runner", play_count: 2, best_score: 0, last_score: 0, played_seconds: 45 },
    ],
    favoriteCategories: ["runner"],
    targetScore: 0,
  },
  {
    name: "equal scores (deterministic tie-break)",
    history: [
      { game_id: "a2", slug: "canvas-breakout", category_slug: "arcade", play_count: 3, best_score: 500, last_score: 500, played_seconds: 300 },
      { game_id: "a4", slug: "retro-snake", category_slug: "classic", play_count: 3, best_score: 500, last_score: 500, played_seconds: 300 },
    ],
    favoriteCategories: [],
    targetScore: 500,
  },
  {
    name: "large values",
    history: [
      { game_id: "a1", slug: "2048", category_slug: "puzzle", play_count: 250, best_score: 1048576, last_score: 65536, played_seconds: 54000 },
    ],
    favoriteCategories: ["puzzle"],
    targetScore: 1048576,
  },
  {
    name: "negative / invalid values sanitized",
    history: [
      { game_id: "a1", slug: "2048", category_slug: "puzzle", play_count: -5, best_score: -100, last_score: -10, played_seconds: -30 },
    ],
    favoriteCategories: [],
    targetScore: 0,
  },
];

async function loadRealWasm() {
  const wasmJsUrl = pathToFileURL(path.resolve(process.cwd(), "public/wasm/arcade_engine.js")).href;
  const wasmBinary = fs.readFileSync(path.resolve(process.cwd(), "public/wasm/arcade_engine.wasm"));
  const mod = await import(/* @vite-ignore */ wasmJsUrl);
  return await mod.default({ wasmBinary });
}

afterEach(() => {
  setWasmLoaderForTesting(null);
});

describe("M3.4.3 C++20 WASM vs TypeScript Fallback Exact Parity", () => {
  it("produces semantically identical analytics & recommendation outputs across all 7 golden fixtures", async () => {
    setWasmLoaderForTesting(loadRealWasm);

    for (const fx of GOLDEN_FIXTURES) {
      const wasmA = await analyzePlayer({
        history: fx.history,
        favoriteCategories: fx.favoriteCategories,
        targetScore: fx.targetScore,
      });
      const tsA = analyzePlayerFallback(fx.history, fx.favoriteCategories, fx.targetScore ?? -1);

      expect(wasmA.engine, `Fixture '${fx.name}' should run on WASM`).toBe("wasm");
      expect(wasmA.result.total_play_count, fx.name).toBe(tsA.total_play_count);
      expect(wasmA.result.unique_games_played, fx.name).toBe(tsA.unique_games_played);
      expect(wasmA.result.total_played_seconds, fx.name).toBe(tsA.total_played_seconds);
      expect(wasmA.result.avg_duration_per_game, fx.name).toBeCloseTo(tsA.avg_duration_per_game, 4);
      expect(wasmA.result.avg_best_score, fx.name).toBeCloseTo(tsA.avg_best_score, 4);
      expect(wasmA.result.max_best_score, fx.name).toBe(tsA.max_best_score);
      expect(wasmA.result.min_best_score, fx.name).toBe(tsA.min_best_score);
      expect(wasmA.result.sorted_best_scores, fx.name).toEqual(tsA.sorted_best_scores);
      expect(wasmA.result.target_score_rank, fx.name).toBe(tsA.target_score_rank);
      expect(wasmA.result.most_played_game_id, fx.name).toBe(tsA.most_played_game_id);
      expect(wasmA.result.top_scoring_game_id, fx.name).toBe(tsA.top_scoring_game_id);
      expect(wasmA.result.favorite_category_slug, fx.name).toBe(tsA.favorite_category_slug);
      expect(wasmA.result.engagement_tier, fx.name).toBe(tsA.engagement_tier);

      const wasmR = await recommendGames({
        catalog: CATALOG_4,
        history: fx.history,
        favoriteCategories: fx.favoriteCategories,
      });
      const tsR = recommendGamesFallback(CATALOG_4, fx.history, fx.favoriteCategories);

      expect(wasmR.engine, fx.name).toBe("wasm");
      expect(wasmR.recommendations.length, fx.name).toBe(tsR.length);
      for (let i = 0; i < tsR.length; i++) {
        expect(wasmR.recommendations[i].slug, `${fx.name}[${i}]`).toBe(tsR[i].slug);
        expect(wasmR.recommendations[i].score, `${fx.name}[${i}]`).toBeCloseTo(tsR[i].score, 4);
        expect(wasmR.recommendations[i].reason, `${fx.name}[${i}]`).toBe(tsR[i].reason);
      }
    }
  });

  it("automatically falls back to TypeScript when WASM loader fails", async () => {
    setWasmLoaderForTesting(async () => {
      throw new Error("Simulated WASM load failure");
    });

    const aRes = await analyzePlayer({
      history: GOLDEN_FIXTURES[2].history,
      favoriteCategories: GOLDEN_FIXTURES[2].favoriteCategories,
      targetScore: 2048,
    });
    expect(aRes.engine).toBe("typescript");
    expect(aRes.result.total_play_count).toBe(10);
    expect(aRes.result.engagement_tier).toBe("Kompetitif");

    const rRes = await recommendGames({
      catalog: CATALOG_4,
      history: GOLDEN_FIXTURES[2].history,
      favoriteCategories: GOLDEN_FIXTURES[2].favoriteCategories,
    });
    expect(rRes.engine).toBe("typescript");
    expect(rRes.recommendations[0].slug).toBe("canvas-breakout");
  });

  it("recovers to WASM on a subsequent call after a transient WASM load failure", async () => {
    let attempts = 0;
    setWasmLoaderForTesting(async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new Error("Transient WASM fetch timeout");
      }
      return loadRealWasm();
    });

    const first = await analyzePlayer({
      history: GOLDEN_FIXTURES[1].history,
      favoriteCategories: GOLDEN_FIXTURES[1].favoriteCategories,
    });
    expect(first.engine).toBe("typescript");

    const second = await analyzePlayer({
      history: GOLDEN_FIXTURES[1].history,
      favoriteCategories: GOLDEN_FIXTURES[1].favoriteCategories,
    });
    expect(second.engine).toBe("wasm");
    expect(second.result).toEqual(first.result);
    expect(attempts).toBe(2);
  });
});
