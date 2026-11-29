import { describe, it, expect, vi, beforeEach } from "vitest";

const CHESS_ID = "a0000001-0000-0000-0000-000000000011";
const GAME_2048_ID = "a0000001-0000-0000-0000-000000000001";

let currentUserId: string | null = "user-alpha";

const mockInsert = vi.fn();
const mockDeleteEq2 = vi.fn();
const mockSelectFavsOrder = vi.fn();
const mockMaybeSingle = vi.fn();
const mockRpc = vi.fn();
const mockHistoryLimit = vi.fn();

vi.mock("@/lib/supabase/client", () => ({
  isSupabaseConfigured: () => true,
  getSupabaseBrowserClient: () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: currentUserId ? { id: currentUserId } : null },
      })),
    },
    from: (table: string) => {
      if (table === "favorites") {
        return {
          insert: () => ({ abortSignal: mockInsert }),
          delete: () => ({
            eq: () => ({
              eq: () => ({ abortSignal: mockDeleteEq2 }),
            }),
          }),
          select: (cols: string) => {
            if (cols === "game_id") {
              return {
                eq: () => ({
                  eq: () => ({
                    abortSignal: () => ({ maybeSingle: mockMaybeSingle }),
                  }),
                }),
              };
            }
            return {
              eq: () => ({
                order: () => ({ abortSignal: mockSelectFavsOrder }),
              }),
            };
          },
        };
      }
      if (table === "game_history") {
        return {
          select: () => ({
            eq: () => ({
              order: () => ({
                limit: () => ({ abortSignal: mockHistoryLimit }),
              }),
            }),
          }),
        };
      }
      // games table for getGameById fallback
      return {
        select: () => ({
          eq: () => ({
            eq: () => ({
              abortSignal: () => ({ maybeSingle: async () => ({ data: null, error: null }) }),
            }),
          }),
        }),
      };
    },
    rpc: () => ({ abortSignal: mockRpc }),
  }),
}));

import {
  addFavorite,
  getFavorites,
  isGameFavorited,
  removeFavorite,
  clearLocalFavoritesStore,
} from "./favorites";
import {
  recordPlayHistory,
  getPlayHistory,
  clearLocalHistoryStore,
} from "./history";

describe("Cloud Mode FK 23503 Fallback — Per-User Persistence & Merging", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    currentUserId = "user-alpha";
    clearLocalFavoritesStore();
    clearLocalHistoryStore();
    mockSelectFavsOrder.mockResolvedValue({ data: [], error: null });
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockDeleteEq2.mockResolvedValue({ error: null });
    mockHistoryLimit.mockResolvedValue({ data: [], error: null });
  });

  it("Favorites: add (23503), getFavorites merge, isGameFavorited, remove, and strict user isolation", async () => {
    mockInsert.mockResolvedValueOnce({ error: { code: "23503", message: "fk violation" } });

    const added = await addFavorite("user-alpha", CHESS_ID);
    expect(added).toBe(true);

    // Must be visible to user-alpha in Cloud mode
    expect(await isGameFavorited("user-alpha", CHESS_ID)).toBe(true);
    const alphaFavs = await getFavorites("user-alpha");
    expect(alphaFavs.map((g) => g.id)).toContain(CHESS_ID);

    // Must NOT leak to user-beta after account switch
    currentUserId = "user-beta";
    expect(await isGameFavorited("user-beta", CHESS_ID)).toBe(false);
    const betaFavs = await getFavorites("user-beta");
    expect(betaFavs.length).toBe(0);

    // Removing for user-alpha removes from local fallback cleanly
    currentUserId = "user-alpha";
    await removeFavorite("user-alpha", CHESS_ID);
    expect(await isGameFavorited("user-alpha", CHESS_ID)).toBe(false);
    expect((await getFavorites("user-alpha")).length).toBe(0);
  });

  it("History: record (23503) deduplicates sessionId, merges with Cloud history, and isolates users", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { code: "23503", message: "fk violation" } });

    const first = await recordPlayHistory("user-alpha", CHESS_ID, 42, 350, "sess-1");
    expect(first).toBe(true);

    // Duplicate sessionId rejected
    const dup = await recordPlayHistory("user-alpha", CHESS_ID, 42, 350, "sess-1");
    expect(dup).toBe(false);

    // Cloud returns 2048; getPlayHistory must merge Cloud 2048 + local Chess without duplicates
    mockHistoryLimit.mockResolvedValueOnce({
      data: [
        {
          id: "cloud-1",
          user_id: "user-alpha",
          game_id: GAME_2048_ID,
          played_seconds: 120,
          best_score: 2048,
          last_score: 1024,
          play_count: 3,
          last_played_at: "2026-11-29T10:00:00.000Z",
          created_at: "2026-11-29T09:00:00.000Z",
          games: null,
        },
      ],
      error: null,
    });

    const merged = await getPlayHistory("user-alpha", 20);
    expect(merged.map((h) => h.gameId)).toEqual([CHESS_ID, GAME_2048_ID]);
    expect(merged[0].bestScore).toBe(350);
    expect(merged[0].game?.slug).toBe("chess");

    // Switching to user-beta does NOT expose user-alpha's local history
    currentUserId = "user-beta";
    const betaHist = await getPlayHistory("user-beta", 20);
    expect(betaHist.length).toBe(0);
  });
});

