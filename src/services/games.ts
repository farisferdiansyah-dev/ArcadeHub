import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Category, Game, GameFilter } from "../types";
import {
  getPublishedRegistryEntries,
  getRegistryEntryById,
  getRegistryEntryBySlug,
  toPlatformGame,
} from "../lib/gameRegistry";

interface RawCategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  created_at: string;
  updated_at: string;
}

interface RawGameRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  category_id: string;
  source_type: Game["sourceType"];
  play_url: string;
  embed_allowed: boolean;
  thumbnail_url: string;
  banner_url: string | null;
  author: string;
  license: string;
  source_code_url: string | null;
  view_count: number | string;
  play_count: number | string;
  popularity_score: number | string;
  is_published: boolean;
  metadata: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
  categories?: RawCategoryRow | RawCategoryRow[] | null;
}

function mapCategory(row?: RawCategoryRow | RawCategoryRow[] | null): Category | undefined {
  if (!row) return undefined;
  const c = Array.isArray(row) ? row[0] : row;
  if (!c) return undefined;
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    description: c.description,
    icon: c.icon,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
  };
}

function mapGame(g: RawGameRow): Game {
  return {
    id: g.id,
    title: g.title,
    slug: g.slug,
    description: g.description,
    categoryId: g.category_id,
    sourceType: g.source_type,
    playUrl: g.play_url,
    embedAllowed: g.embed_allowed,
    thumbnailUrl: g.thumbnail_url,
    bannerUrl: g.banner_url,
    author: g.author,
    license: g.license,
    sourceCodeUrl: g.source_code_url,
    viewCount: Number(g.view_count),
    playCount: Number(g.play_count),
    popularityScore: Number(g.popularity_score),
    isPublished: g.is_published,
    metadata: g.metadata || {},
    createdAt: g.created_at,
    updatedAt: g.updated_at,
    category: mapCategory(g.categories),
  };
}

function applyGameFilters(games: Game[], filter?: GameFilter): Game[] {
  let results = games.filter((g) => g.isPublished);
  if (filter?.sourceType) {
    results = results.filter((g) => g.sourceType === filter.sourceType);
  }
  if (filter?.search && filter.search.trim().length > 0) {
    const q = filter.search.trim().toLowerCase();
    results = results.filter((g) => g.title.toLowerCase().includes(q));
  }
  if (filter?.categorySlug) {
    results = results.filter((g) => g.category?.slug === filter.categorySlug);
  }
  if (filter?.limit) {
    results = results.slice(0, filter.limit);
  }
  return results;
}

export async function listGames(filter?: GameFilter): Promise<Game[]> {
  const registryGames = getPublishedRegistryEntries().map(toPlatformGame);

  if (!isSupabaseConfigured()) {
    return applyGameFilters(registryGames, filter);
  }

  try {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("games")
      .select("*, categories(*)")
      .eq("is_published", true)
      .order("popularity_score", { ascending: false })
      .abortSignal(AbortSignal.timeout(5000));

    if (error) {
      return applyGameFilters(registryGames, filter);
    }

    const dbBySlug = new Map<string, Game>();
    for (const row of (data || []) as unknown as RawGameRow[]) {
      const mapped = mapGame(row);
      dbBySlug.set(mapped.slug, mapped);
    }

    // Merge DB live counts/metadata with centralized Dynamic Game Registry
    const merged = registryGames.map((regGame) => {
      const dbGame = dbBySlug.get(regGame.slug);
      if (!dbGame) return regGame;
      return {
        ...regGame,
        viewCount: dbGame.viewCount,
        playCount: dbGame.playCount,
        popularityScore: dbGame.popularityScore,
        category: dbGame.category || regGame.category,
      };
    });

    return applyGameFilters(merged, filter);
  } catch {
    return applyGameFilters(registryGames, filter);
  }
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  const regEntry = getRegistryEntryBySlug(slug);
  if (!regEntry) return null;
  const regGame = toPlatformGame(regEntry);

  if (!isSupabaseConfigured()) {
    return regGame;
  }

  try {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("games")
      .select("*, categories(*)")
      .eq("slug", slug)
      .eq("is_published", true)
      .abortSignal(AbortSignal.timeout(5000))
      .maybeSingle();

    if (error || !data) {
      return regGame;
    }

    const dbGame = mapGame(data as unknown as RawGameRow);
    return {
      ...regGame,
      viewCount: dbGame.viewCount,
      playCount: dbGame.playCount,
      popularityScore: dbGame.popularityScore,
      category: dbGame.category || regGame.category,
    };
  } catch {
    return regGame;
  }
}

export async function getGameById(id: string): Promise<Game | null> {
  const regEntry = getRegistryEntryById(id);
  if (!regEntry) return null;
  return toPlatformGame(regEntry);
}
