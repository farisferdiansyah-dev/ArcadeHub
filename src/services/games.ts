import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Category, Game, GameFilter } from "../types";
import { SEED_CATEGORIES, SEED_GAMES } from "./seedData";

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

function attachSeedCategory(game: Game): Game {
  const category = SEED_CATEGORIES.find((c) => c.id === game.categoryId);
  return { ...game, category };
}

export async function listGames(filter?: GameFilter): Promise<Game[]> {
  if (!isSupabaseConfigured()) {
    let results = SEED_GAMES.filter((g) => g.isPublished).map(attachSeedCategory);
    if (filter?.sourceType) {
      results = results.filter((g) => g.sourceType === filter.sourceType);
    }
    if (filter?.search) {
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

  const supabase = getSupabaseBrowserClient();
  const selectClause = filter?.categorySlug ? "*, categories!inner(*)" : "*, categories(*)";

  let query = supabase
    .from("games")
    .select(selectClause)
    .eq("is_published", true)
    .order("popularity_score", { ascending: false });

  if (filter?.categorySlug) {
    query = query.eq("categories.slug", filter.categorySlug);
  }
  if (filter?.sourceType) {
    query = query.eq("source_type", filter.sourceType);
  }
  if (filter?.search && filter.search.trim().length > 0) {
    query = query.ilike("title", `%${filter.search.trim()}%`);
  }
  if (filter?.limit) {
    query = query.limit(filter.limit);
  }

  const { data, error } = await query.abortSignal(AbortSignal.timeout(5000));
  if (error) {
    throw new Error(`Failed to load games: ${error.message}`);
  }

  return ((data || []) as unknown as RawGameRow[]).map(mapGame);
}

export async function getGameBySlug(slug: string): Promise<Game | null> {
  if (!isSupabaseConfigured()) {
    const found = SEED_GAMES.find((g) => g.isPublished && g.slug === slug);
    return found ? attachSeedCategory(found) : null;
  }

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("games")
    .select("*, categories(*)")
    .eq("slug", slug)
    .eq("is_published", true)
    .abortSignal(AbortSignal.timeout(5000))
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load game '${slug}': ${error.message}`);
  }

  return data ? mapGame(data as unknown as RawGameRow) : null;
}

export async function getGameById(id: string): Promise<Game | null> {
  if (!isSupabaseConfigured()) {
    const found = SEED_GAMES.find((g) => g.isPublished && g.id === id);
    return found ? attachSeedCategory(found) : null;
  }

  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("games")
    .select("*, categories(*)")
    .eq("id", id)
    .eq("is_published", true)
    .abortSignal(AbortSignal.timeout(5000))
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load game '${id}': ${error.message}`);
  }

  return data ? mapGame(data as unknown as RawGameRow) : null;
}
