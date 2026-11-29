import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Game } from "../types";
import { getGameById } from "./games";

const localFavoritesStore = new Map<string, Set<string>>();

interface JoinedFavoriteRow {
  game_id: string;
  games: {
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
    categories?: {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      icon: string | null;
      created_at: string;
      updated_at: string;
    } | null;
  } | null;
}

export async function getFavorites(userId: string): Promise<Game[]> {
  if (!isSupabaseConfigured()) {
    const userFavs = localFavoritesStore.get(userId) || new Set();
    const games: Game[] = [];
    for (const gameId of userFavs) {
      const game = await getGameById(gameId);
      if (game) games.push(game);
    }
    return games;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data, error } = await supabase
    .from("favorites")
    .select("game_id, games(*, categories(*))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    throw new Error(`Gagal memuat favorit: ${error.message}`);
  }

  return ((data || []) as unknown as JoinedFavoriteRow[])
    .filter((row) => row.games && row.games.is_published)
    .map((row) => {
      const g = row.games!;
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
        category: g.categories
          ? {
              id: g.categories.id,
              name: g.categories.name,
              slug: g.categories.slug,
              description: g.categories.description,
              icon: g.categories.icon,
              createdAt: g.categories.created_at,
              updatedAt: g.categories.updated_at,
            }
          : undefined,
      };
    });
}

export async function addFavorite(userId: string, gameId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    if (!localFavoritesStore.has(userId)) {
      localFavoritesStore.set(userId, new Set());
    }
    localFavoritesStore.get(userId)!.add(gameId);
    return true;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Anda harus masuk untuk menyimpan favorit.");
  }

  const { error } = await supabase
    .from("favorites")
    .insert({ user_id: user.id, game_id: gameId })
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    // 23505 = unique_violation (already favorited) -> treat safely as idempotent success
    if (error.code === "23505") return true;
    throw new Error(`Gagal menyimpan favorit: ${error.message}`);
  }
  return true;
}

export async function removeFavorite(userId: string, gameId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    localFavoritesStore.get(userId)?.delete(gameId);
    return true;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Anda harus masuk untuk menghapus favorit.");
  }

  const { error } = await supabase
    .from("favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("game_id", gameId)
    .abortSignal(AbortSignal.timeout(5000));

  if (error) {
    throw new Error(`Gagal menghapus favorit: ${error.message}`);
  }
  return true;
}

export async function isGameFavorited(userId: string, gameId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    return localFavoritesStore.get(userId)?.has(gameId) ?? false;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  const { data, error } = await supabase
    .from("favorites")
    .select("game_id")
    .eq("user_id", user.id)
    .eq("game_id", gameId)
    .abortSignal(AbortSignal.timeout(5000))
    .maybeSingle();

  if (error) {
    throw new Error(`Gagal memeriksa status favorit: ${error.message}`);
  }

  return Boolean(data);
}
