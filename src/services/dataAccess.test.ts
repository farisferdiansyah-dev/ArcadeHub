import { describe, it, expect } from "vitest";
import { listCategories, getCategoryBySlug } from "./categories";
import { listGames, getGameBySlug, getGameById } from "./games";
import { addFavorite, getFavorites, isGameFavorited, removeFavorite } from "./favorites";
import { recordPlayHistory, getPlayHistory } from "./history";
import { checkDatabaseConnectivity } from "../lib/supabase/health";

describe("Categories Data Access Layer", () => {
  it("retrieves list of all categories", async () => {
    const categories = await listCategories();
    expect(categories.length).toBeGreaterThanOrEqual(4);
    const slugs = categories.map((c) => c.slug);
    expect(slugs).toContain("puzzle");
    expect(slugs).toContain("arcade");
    expect(slugs).toContain("runner");
    expect(slugs).toContain("classic");
  });

  it("fetches single category by valid slug", async () => {
    const cat = await getCategoryBySlug("puzzle");
    expect(cat).not.toBeNull();
    expect(cat?.name).toBe("Puzzle & Logic");
  });

  it("returns null for non-existent category slug", async () => {
    const cat = await getCategoryBySlug("non-existent-xyz");
    expect(cat).toBeNull();
  });
});

describe("Games Data Access Layer", () => {
  it("lists only published games by default", async () => {
    const games = await listGames();
    expect(games.length).toBeGreaterThanOrEqual(4);
    for (const g of games) {
      expect(g.isPublished).toBe(true);
    }
    // Hextris is unpublished pending legal review, so it must never appear in public listing
    const slugs = games.map((g) => g.slug);
    expect(slugs).not.toContain("hextris");
  });

  it("filters games by search query", async () => {
    const searchResults = await listGames({ search: "2048" });
    expect(searchResults.length).toBe(1);
    expect(searchResults[0].slug).toBe("2048");
  });

  it("filters games by category", async () => {
    const runnerGames = await listGames({ categorySlug: "runner" });
    expect(runnerGames.length).toBeGreaterThanOrEqual(1);
    const slugs = runnerGames.map((g) => g.slug);
    expect(slugs).toContain("chromium-dino");
  });

  it("fetches single game by slug", async () => {
    const game = await getGameBySlug("2048");
    expect(game).not.toBeNull();
    expect(game?.author).toBe("Gabriele Cirulli");
    expect(game?.license).toBe("MIT");
  });

  it("fetches single game by ID", async () => {
    const game = await getGameById("a0000001-0000-0000-0000-000000000001");
    expect(game).not.toBeNull();
    expect(game?.title).toBe("2048");
  });
});

describe("Favorites Data Access Layer", () => {
  const testUserId = "user-test-uuid-001";
  const gameId = "a0000001-0000-0000-0000-000000000001";

  it("manages user favorites lifecycle", async () => {
    // 1. Add to favorites
    await addFavorite(testUserId, gameId);
    let isFav = await isGameFavorited(testUserId, gameId);
    expect(isFav).toBe(true);

    // 2. Fetch favorites list
    const favs = await getFavorites(testUserId);
    expect(favs.some((g) => g.id === gameId)).toBe(true);

    // 3. Remove favorite
    await removeFavorite(testUserId, gameId);
    isFav = await isGameFavorited(testUserId, gameId);
    expect(isFav).toBe(false);
  });
});

describe("Game History Data Access Layer", () => {
  const testUserId = "user-test-uuid-002";
  const gameId = "a0000001-0000-0000-0000-000000000002";

  it("records and retrieves user play history", async () => {
    await recordPlayHistory(testUserId, gameId, 180);
    const history = await getPlayHistory(testUserId);
    expect(history.length).toBeGreaterThanOrEqual(1);
    const record = history.find((h) => h.gameId === gameId);
    expect(record).toBeDefined();
    expect(record?.playedSeconds).toBeGreaterThanOrEqual(180);
  });
});

describe("Database Health & Connectivity", () => {
  it("safely queries database health without unhandled exceptions", async () => {
    const health = await checkDatabaseConnectivity();
    expect(health).toHaveProperty("connected");
    expect(health).toHaveProperty("mode");
    expect(health).toHaveProperty("latencyMs");
    expect(health).toHaveProperty("message");
    expect(typeof health.latencyMs).toBe("number");
  });
});
