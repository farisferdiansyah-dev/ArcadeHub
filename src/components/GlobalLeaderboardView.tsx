"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerLevelBadge } from "@/components/PlayerLevelBadge";
import { PlayerTierBadge, XpProgressBar } from "@/components/PlayerTierBadge";
import {
  getGlobalLeaderboard,
  GlobalLeaderboardResult,
  GlobalLeaderboardSort,
} from "@/services/leaderboard";
import { GAME_VALIDATION_RULES } from "@/lib/competitive";

const SORT_OPTIONS: Array<{ key: GlobalLeaderboardSort; label: string }> = [
  { key: "xp", label: "XP Tertinggi" },
  { key: "points", label: "Total Poin" },
  { key: "games", label: "Jumlah Sesi" },
];

export function GlobalLeaderboardView() {
  const { user } = useAuth();
  const [sortBy, setSortBy] = useState<GlobalLeaderboardSort>("xp");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<GlobalLeaderboardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 15;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getGlobalLeaderboard({
        sortBy,
        page,
        pageSize,
        currentUserId: user?.id ?? null,
      });
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat papan peringkat global.");
    } finally {
      setLoading(false);
    }
  }, [sortBy, page, user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-8">
      {/* Per-Game Leaderboard Navigation Strip */}
      <section aria-label="Peringkat Per Game" className="flex flex-wrap items-center gap-2.5">
        <span className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
          Peringkat Game:
        </span>
        {Object.values(GAME_VALIDATION_RULES).map((g) => (
          <Link
            key={g.slug}
            href={`/peringkat/${g.slug}`}
            className="border-2 border-ink bg-white px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-colors hover:bg-crimson hover:text-white"
          >
            {g.title}
          </Link>
        ))}
      </section>

      {/* Current User Highlight Card */}
      {user && data?.currentUserEntry && (
        <section
          aria-label="Posisi Anda"
          className="manga-panel manga-halftone space-y-4 border-crimson p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center border-2 border-ink bg-crimson font-mono text-sm font-bold text-white">
                #{data.currentUserEntry.globalRank}
              </div>
              <PlayerAvatar avatarUrl={data.currentUserEntry.avatarUrl} size={44} />
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-crimson">
                  Posisi Anda Saat Ini
                </p>
                <p className="font-display text-lg font-bold text-ink">
                  {data.currentUserEntry.displayName ||
                    data.currentUserEntry.username ||
                    "Pemain"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
              <PlayerTierBadge tier={data.currentUserEntry.tier} size="md" />
              <span>
                Poin: <strong className="text-ink">{data.currentUserEntry.totalPoints.toLocaleString("id-ID")}</strong>
              </span>
              <span>
                Sesi: <strong className="text-ink">{data.currentUserEntry.gamesPlayed}</strong>
              </span>
            </div>
          </div>
          <XpProgressBar totalXp={data.currentUserEntry.totalXp} />
        </section>
      )}

      {/* Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Urutkan Peringkat">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => {
                setSortBy(opt.key);
                setPage(1);
              }}
              className={`border-2 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-colors ${
                sortBy === opt.key
                  ? "border-ink bg-crimson text-white shadow-manga-sm"
                  : "border-ink bg-white text-ink hover:bg-stone"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        {data && (
          <p className="font-mono text-xs text-muted">
            Total Pemain: <strong className="text-ink">{data.total}</strong>
          </p>
        )}
      </div>

      {/* Loading Skeleton */}
      {loading && (
        <div role="status" aria-label="Memuat papan peringkat" className="manga-panel divide-y-2 divide-ink/10">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between p-5 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 bg-ink/15" />
                <div className="h-9 w-9 bg-ink/15" />
                <div className="space-y-1.5">
                  <div className="h-4 w-32 bg-ink/15" />
                  <div className="h-3 w-20 bg-ink/10" />
                </div>
              </div>
              <div className="h-5 w-24 bg-ink/15" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <div role="alert" className="manga-panel-sm border-crimson p-6 text-center">
          <p className="font-display text-base font-bold text-crimson">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-4 border-2 border-ink bg-crimson px-4 py-2 font-mono text-xs font-bold uppercase text-white"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && (!data || data.entries.length === 0) && (
        <div className="manga-panel-sm manga-halftone p-10 text-center">
          <p className="font-display text-lg font-bold text-ink">
            Belum Ada Data Peringkat Global
          </p>
          <p className="mt-1.5 text-sm text-muted">
            {data?.source === "unavailable"
              ? "Skema papan peringkat kompetitif menunggu aktivasi migrasi database di server."
              : "Mainkan salah satu dari 4 game ArcadeHub sambil masuk akun untuk meraih XP dan masuk papan peringkat."}
          </p>
          <Link
            href="/#catalog"
            className="mt-5 inline-block border-2 border-ink bg-crimson px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm hover:bg-crimson-dark"
          >
            Mulai Bermain
          </Link>
        </div>
      )}

      {/* Leaderboard Table */}
      {!loading && !error && data && data.entries.length > 0 && (
        <div className="manga-panel divide-y-2 divide-ink/15">
          {data.entries.map((entry) => {
            const isMe = user?.id === entry.userId;
            const isTop3 = entry.globalRank <= 3;
            return (
              <div
                key={entry.userId}
                className={`grid grid-cols-1 gap-3 p-4 sm:grid-cols-12 sm:items-center sm:px-6 ${
                  isMe ? "bg-crimson/5" : "bg-white"
                }`}
              >
                <div className="flex items-center gap-3 sm:col-span-5">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center border-2 font-mono text-xs font-bold ${
                      isTop3
                        ? "border-ink bg-crimson text-white"
                        : "border-ink bg-paper text-ink"
                    }`}
                  >
                    #{entry.globalRank}
                  </span>
                  <PlayerAvatar avatarUrl={entry.avatarUrl} size={40} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-ink">
                      {entry.displayName || entry.username || "Pemain"}
                      {isMe && (
                        <span className="ml-2 font-mono text-[10px] uppercase text-crimson">
                          (Anda)
                        </span>
                      )}
                    </p>
                    <p className="truncate font-mono text-xs text-muted">
                      @{entry.username || "pemain"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 sm:col-span-2">
                  <PlayerLevelBadge level={entry.level} />
                  <PlayerTierBadge tier={entry.tier} />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs sm:col-span-5 sm:justify-end sm:gap-6">
                  <div>
                    <span className="text-muted">XP: </span>
                    <strong className="text-crimson">
                      {entry.totalXp.toLocaleString("id-ID")}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted">Poin: </span>
                    <strong className="text-ink">
                      {entry.totalPoints.toLocaleString("id-ID")}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted">Sesi: </span>
                    <strong className="text-ink">{entry.gamesPlayed}</strong>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {!loading && !error && data && totalPages > 1 && (
        <div className="flex items-center justify-between font-mono text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="border-2 border-ink bg-white px-4 py-2 font-semibold uppercase text-ink disabled:opacity-40 hover:bg-stone"
          >
            &larr; Sebelumnya
          </button>
          <span className="text-muted">
            Halaman <strong className="text-ink">{page}</strong> dari {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="border-2 border-ink bg-white px-4 py-2 font-semibold uppercase text-ink disabled:opacity-40 hover:bg-stone"
          >
            Berikutnya &rarr;
          </button>
        </div>
      )}
    </div>
  );
}

