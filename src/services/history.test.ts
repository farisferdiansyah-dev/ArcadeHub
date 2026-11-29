import { describe, it, expect, vi, afterEach } from "vitest";
import fs from "fs";
import path from "path";
import * as supabaseClient from "../lib/supabase/client";
import {
  recordPlayHistory,
  getPlayHistory,
  computePlayerStats,
  sanitizeDuration,
  sanitizeScore,
  sanitizeSessionId,
} from "./history";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("M3.3 & M3.5.2 Game History, Concurrency, Idempotency & Security", () => {
  it("sanitizes negative, NaN, Infinity, and extreme durations, scores, and sessionIds", () => {
    expect(sanitizeDuration(-50)).toBe(0);
    expect(sanitizeDuration(NaN)).toBe(0);
    expect(sanitizeDuration(Infinity)).toBe(0);
    expect(sanitizeDuration(-Infinity)).toBe(0);
    expect(sanitizeDuration(999999)).toBe(86400);
    expect(sanitizeDuration(125.8)).toBe(125);

    expect(sanitizeScore(-100)).toBe(0);
    expect(sanitizeScore(NaN)).toBe(0);
    expect(sanitizeScore(Infinity)).toBe(0);
    expect(sanitizeScore(-Infinity)).toBe(0);
    expect(sanitizeScore(99_999_999)).toBe(10_000_000);
    expect(sanitizeScore(2048.9)).toBe(2048);

    expect(sanitizeSessionId(undefined)).toBeNull();
    expect(sanitizeSessionId("   ")).toBeNull();
    expect(sanitizeSessionId("  sess-abc  ")).toBe("sess-abc");
    expect(sanitizeSessionId("x".repeat(200))?.length).toBe(128);
  });

  it("records sessions, updates bestScore monotonically, and prevents duplicate sessionIds", async () => {
    const uid = "m33-history-user-1";
    const game2048 = "a0000001-0000-0000-0000-000000000001";
    const gameSnake = "a0000001-0000-0000-0000-000000000004";

    expect(await recordPlayHistory(uid, game2048, 60, 512, "sess-1")).toBe(true);
    expect(await recordPlayHistory(uid, game2048, 60, 512, "sess-1")).toBe(false);
    expect(await recordPlayHistory(uid, game2048, 30, 256, "sess-2")).toBe(true);
    expect(await recordPlayHistory(uid, game2048, 90, 1024, "sess-3")).toBe(true);
    expect(await recordPlayHistory(uid, gameSnake, 45, 140, "sess-4")).toBe(true);

    const history = await getPlayHistory(uid);
    expect(history.length).toBe(2);

    const rec2048 = history.find((h) => h.gameId === game2048)!;
    expect(rec2048.bestScore).toBe(1024);
    expect(rec2048.lastScore).toBe(1024);
    expect(rec2048.playCount).toBe(3);
    expect(rec2048.playedSeconds).toBe(180);

    const stats = computePlayerStats(history);
    expect(stats.totalSessions).toBe(4);
    expect(stats.totalPlayedSeconds).toBe(225);
    expect(stats.uniqueGamesPlayed).toBe(2);
  });

  it("handles two concurrent distinct sessions without lost updates or best_score regression", async () => {
    const uid = "m352-concurrent-user";
    const gameId = "a0000001-0000-0000-0000-000000000002";

    const [r1, r2] = await Promise.all([
      recordPlayHistory(uid, gameId, 75, 900, "conc-sess-1"),
      recordPlayHistory(uid, gameId, 45, 300, "conc-sess-2"),
    ]);

    expect(r1).toBe(true);
    expect(r2).toBe(true);

    const history = await getPlayHistory(uid);
    const rec = history.find((h) => h.gameId === gameId)!;
    expect(rec.playCount).toBe(2);
    expect(rec.playedSeconds).toBe(120);
    expect(rec.bestScore).toBe(900);
  });

  it("deduplicates two concurrent requests sharing the same sessionId without duplicating duration", async () => {
    const uid = "m352-dup-concurrent-user";
    const gameId = "a0000001-0000-0000-0000-000000000003";

    const [r1, r2] = await Promise.all([
      recordPlayHistory(uid, gameId, 50, 777, "dup-sess-same"),
      recordPlayHistory(uid, gameId, 50, 777, "dup-sess-same"),
    ]);

    expect([r1, r2].filter(Boolean).length).toBe(1);

    const history = await getPlayHistory(uid);
    const rec = history.find((h) => h.gameId === gameId)!;
    expect(rec.playCount).toBe(1);
    expect(rec.playedSeconds).toBe(50);
    expect(rec.bestScore).toBe(777);
  });

  it("invokes atomic record_game_session RPC without trusting client userId and allows safe retry after network failure", async () => {
    vi.spyOn(supabaseClient, "isSupabaseConfigured").mockReturnValue(true);

    const abortSignalMock = vi
      .fn()
      // 1st attempt fails transiently
      .mockResolvedValueOnce({ data: null, error: { message: "network timeout" } })
      // 2nd attempt (retry with same sessionId) succeeds
      .mockResolvedValueOnce({ data: true, error: null })
      // 3rd attempt (duplicate after commit) returns false from DB idempotency
      .mockResolvedValueOnce({ data: false, error: null });

    const rpcMock = vi.fn().mockReturnValue({ abortSignal: abortSignalMock });

    vi.spyOn(supabaseClient, "getSupabaseBrowserClient").mockReturnValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "real-auth-uid" } } }),
      },
      rpc: rpcMock,
    } as unknown as ReturnType<typeof supabaseClient.getSupabaseBrowserClient>);

    const gameId = "a0000001-0000-0000-0000-000000000001";

    // Attempt 1 fails -> throws so caller knows it failed
    await expect(
      recordPlayHistory("spoofed-other-user-id", gameId, 120.9, -50, "retry-sess-1")
    ).rejects.toThrow("network timeout");

    // Attempt 2 (retry with same sessionId) succeeds -> not poisoned by client Set
    const retryOk = await recordPlayHistory("spoofed-other-user-id", gameId, 120.9, 500.7, "retry-sess-1");
    expect(retryOk).toBe(true);

    // Attempt 3 (duplicate) -> DB returns false
    const dupOk = await recordPlayHistory("spoofed-other-user-id", gameId, 120.9, 500.7, "retry-sess-1");
    expect(dupOk).toBe(false);

    // Verify RPC never receives any client userId parameter and sanitizes inputs
    expect(rpcMock).toHaveBeenCalledWith("record_game_session", {
      p_game_id: gameId,
      p_duration_seconds: 120,
      p_score: 0,
      p_session_id: "retry-sess-1",
    });
    const firstCallPayload = rpcMock.mock.calls[0][1] as Record<string, unknown>;
    expect("p_user_id" in firstCallPayload).toBe(false);
    expect("user_id" in firstCallPayload).toBe(false);
  });

  it("verifies migration 000008 enforces atomic UPSERT, idempotency, auth.uid(), SECURITY DEFINER, and EXECUTE grants", () => {
    const sql = fs.readFileSync(
      path.resolve(
        process.cwd(),
        "supabase/migrations/20261129000008_atomic_record_game_session.sql"
      ),
      "utf8"
    );
    expect(sql).toContain("CREATE TABLE IF NOT EXISTS public.game_session_events");
    expect(sql).toContain("PRIMARY KEY (user_id, session_id)");
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.record_game_session(");
    expect(sql).not.toMatch(/p_user_id/i);
    expect(sql).toContain("SECURITY DEFINER");
    expect(sql).toContain("SET search_path = ''");
    expect(sql).toContain("v_user_id := auth.uid();");
    expect(sql).toContain("ON CONFLICT (user_id, session_id) DO NOTHING");
    expect(sql).toContain("ON CONFLICT (user_id, game_id) DO UPDATE SET");
    expect(sql).toContain("GREATEST(public.game_history.best_score, EXCLUDED.best_score)");
    expect(sql).toContain("public.game_history.play_count + 1");
    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.record_game_session(UUID, INTEGER, INTEGER, TEXT) FROM PUBLIC, anon;"
    );
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.record_game_session(UUID, INTEGER, INTEGER, TEXT) TO authenticated;"
    );
  });

  it("verifies all 4 HTML5 game files include ARCADEHUB_SESSION_END postMessage reporting", () => {
    for (const dir of ["2048", "breakout", "dino", "snake"]) {
      const html = fs.readFileSync(
        path.resolve(process.cwd(), `public/games/${dir}/index.html`),
        "utf8"
      );
      expect(html).toContain("ARCADEHUB_SESSION_END");
      expect(html).toContain("window.location.origin");
    }
  });
});
