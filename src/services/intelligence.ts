import {
  analyzePlayerFallback,
  recommendGamesFallback,
  IntelligenceCatalogInput,
  IntelligenceHistoryInput,
  PlayerAnalyticsOutput,
  RecommendationOutput,
} from "./intelligenceFallback";

export type {
  IntelligenceCatalogInput,
  IntelligenceHistoryInput,
  PlayerAnalyticsOutput,
  RecommendationOutput,
};

interface EmscriptenModule {
  ccall: (
    ident: string,
    returnType: "string" | "number" | null,
    argTypes: Array<"string" | "number">,
    args: Array<string | number>
  ) => string;
}

type WasmLoaderFn = () => Promise<EmscriptenModule>;

let cachedModule: EmscriptenModule | null = null;
let loadPromise: Promise<EmscriptenModule | null> | null = null;
let customLoader: WasmLoaderFn | null = null;

async function defaultLoadWasm(): Promise<EmscriptenModule> {
  if (typeof window !== "undefined") {
    const url = "/wasm/arcade_engine.js";
    const mod = await import(/* webpackIgnore: true */ url);
    return await mod.default();
  }
  throw new Error("WASM browser loader unavailable outside browser context");
}

async function getWasmModule(): Promise<EmscriptenModule | null> {
  if (cachedModule) return cachedModule;
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const loader = customLoader || defaultLoadWasm;
        const mod = await loader();
        cachedModule = mod;
        return mod;
      } catch {
        // Clear failed promise so transient load errors can recover on later calls
        loadPromise = null;
        return null;
      }
    })();
  }
  return loadPromise;
}

export function setWasmLoaderForTesting(loader: WasmLoaderFn | null): void {
  customLoader = loader;
  cachedModule = null;
  loadPromise = null;
}

export function resetWasmCache(): void {
  cachedModule = null;
  loadPromise = null;
}

export async function analyzePlayer(params: {
  history: IntelligenceHistoryInput[];
  favoriteCategories: string[];
  targetScore?: number;
}): Promise<{ engine: "wasm" | "typescript"; result: PlayerAnalyticsOutput }> {
  const mod = await getWasmModule();
  if (mod) {
    try {
      const payload = JSON.stringify({
        task: "analyze_player",
        history: params.history,
        favorite_categories: params.favoriteCategories,
        ...(params.targetScore !== undefined ? { target_score: params.targetScore } : {}),
      });
      const raw = mod.ccall("arcade_process_json", "string", ["string"], [payload]);
      const parsed = JSON.parse(raw) as { status: string; data?: PlayerAnalyticsOutput };
      if (parsed.status === "ok" && parsed.data) {
        return { engine: "wasm", result: parsed.data };
      }
    } catch {
      // fall through to TypeScript fallback
    }
  }

  return {
    engine: "typescript",
    result: analyzePlayerFallback(
      params.history,
      params.favoriteCategories,
      params.targetScore ?? -1
    ),
  };
}

export async function recommendGames(params: {
  catalog: IntelligenceCatalogInput[];
  history: IntelligenceHistoryInput[];
  favoriteCategories: string[];
}): Promise<{ engine: "wasm" | "typescript"; recommendations: RecommendationOutput[] }> {
  const mod = await getWasmModule();
  if (mod) {
    try {
      const payload = JSON.stringify({
        task: "recommend_games",
        catalog: params.catalog,
        history: params.history,
        favorite_categories: params.favoriteCategories,
      });
      const raw = mod.ccall("arcade_process_json", "string", ["string"], [payload]);
      const parsed = JSON.parse(raw) as {
        status: string;
        data?: { recommendations: RecommendationOutput[] };
      };
      if (parsed.status === "ok" && parsed.data?.recommendations) {
        return { engine: "wasm", recommendations: parsed.data.recommendations };
      }
    } catch {
      // fall through to TypeScript fallback
    }
  }

  return {
    engine: "typescript",
    recommendations: recommendGamesFallback(
      params.catalog,
      params.history,
      params.favoriteCategories
    ),
  };
}
