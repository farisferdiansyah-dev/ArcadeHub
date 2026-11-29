import { getSupabaseBrowserClient, isSupabaseConfigured } from "../lib/supabase/client";
import { Game } from "../types";
import { getGameById } from "./games";

const localFavoritesStore = new Map<string, Set<string>>();
const FAVORITES_STORAGE_PREFIX = "arcadehub:v2:favorites:";

function hasLocalStorage(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  } catch {
    return false;
  }
}

function readLocalFavoriteIds(userId: string): Set<string> {
  const merged = new Set<string>(localFavoritesStore.get(userId) || []);
  if (hasLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(`${FAVORITES_STORAGE_PREFIX}${userId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === "string" && id.length > 0) merged.add(id);
          }
        }
      }
    } catch {
      // Ignore malformed storage entries
    }
  }
  localFavoritesStore.set(userId, merged);
  return merged;
}

function writeLocalFavoriteIds(userId: string, ids: Set<string>): void {
  const copy = new Set(ids);
  localFavoritesStore.set(userId, copy);
  if (hasLocalStorage()) {
    try {
      if (copy.size === 0) {
        window.localStorage.removeItem(`${FAVORITES_STORAGE_PREFIX}${userId}`);
      } else {
        window.localStorage.setItem(
          `${FAVORITES_STORAGE_PREFIX}${userId}`,
          JSON.stringify(Array.from(copy))
        );
      }
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function clearLocalFavoritesStore(userId?: string): void {
  if (userId) {
    localFavoritesStore.delete(userId);
    if (hasLocalStorage()) {
      try {
        window.localStorage.removeItem(`${FAVORITES_STORAGE_PREFIX}${userId}`);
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
        if (k && k.startsWith(FAVORITES_STORAGE_PREFIX)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore
    }
  }
  localFavoritesStore.clear();
}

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
    const userFavs = readLocalFavoriteIds(userId);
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

  const cloudGames: Game[] = ((data || []) as unknown as JoinedFavoriteRow[])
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

  // Merge user-scoped local fallback favorites (for registry games not yet seeded in Cloud)
  const seenIds = new Set(cloudGames.map((g) => g.id));
  const localIds = readLocalFavoriteIds(user.id);
  for (const localGameId of localIds) {
    if (seenIds.has(localGameId)) continue;
    const game = await getGameById(localGameId);
    if (game && game.isPublished) {
      seenIds.add(game.id);
      cloudGames.push(game);
    }
  }

  return cloudGames;
}

export async function addFavorite(userId: string, gameId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const ids = readLocalFavoriteIds(userId);
    ids.add(gameId);
    writeLocalFavoriteIds(userId, ids);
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
    // 23503 = foreign_key_violation for registry-only games not yet seeded in Cloud public.games
    if (error.code === "23503") {
      const ids = readLocalFavoriteIds(user.id);
      ids.add(gameId);
      writeLocalFavoriteIds(user.id, ids);
      return true;
    }
    throw new Error(`Gagal menyimpan favorit: ${error.message}`);
  }
  return true;
}

export async function removeFavorite(userId: string, gameId: string): Promise<boolean> {
  if (!isSupabaseConfigured()) {
    const ids = readLocalFavoriteIds(userId);
    ids.delete(gameId);
    writeLocalFavoriteIds(userId, ids);
    return true;
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Anda harus masuk untuk menghapus favorit.");
  }

  const localIds = readLocalFavoriteIds(user.id);
  if (localIds.has(gameId)) {
    localIds.delete(gameId);
    writeLocalFavoriteIds(user.id, localIds);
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
    return readLocalFavoriteIds(userId).has(gameId);
  }

  const supabase = getSupabaseBrowserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return false;

  if (readLocalFavoriteIds(user.id).has(gameId)) {
    return true;
  }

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
