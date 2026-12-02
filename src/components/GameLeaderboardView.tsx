"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { GameLeaderboardResult, getGameLeaderboard } from "@/services/leaderboard";

export function GameLeaderboardView({
  gameSlug,
  compact = false,
}: {
  gameSlug: string;
  compact?: boolean;
}) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<GameLeaderboardResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = compact ? 5 : 15;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getGameLeaderboard(gameSlug, {
        page,
        pageSize,
        currentUserId: user?.id ?? null,
      });
      setData(res);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat papan peringkat game.");
    } finally {
      setLoading(false);
    }
  }, [gameSlug, page, pageSize, user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-5">
      {/* Honest Verification Notice */}
      <div className="border-2 border-ink/25 bg-paper px-4 py-3 font-mono text-[11px] leading-relaxed text-muted">
        <strong className="text-ink">Catatan Integritas Skor:</strong> Seluruh skor melewati validasi aturan khusus game, batas laju, dan idempotensi di server. Karena 4 game HTML5 berjalan di sisi klien (iframe), skor ditandai secara transparan sebagai{" "}
        <span className="font-semibold text-ink">Validasi Aturan (Iframe)</span> dan hanya memperoleh XP aktivitas.
      </div>

      {/* Current Player Rank Banner */}
      {user && data?.currentUserEntry && (
        <div className="manga-panel-sm flex flex-wrap items-center justify-between gap-3 border-crimson bg-white p-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center border-2 border-ink bg-crimson font-mono text-xs font-bold text-white">
              #{data.currentUserEntry.gameRank}
            </span>
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-crimson">
                Peringkat Anda di Game Ini
              </p>
              <p className="font-display text-sm font-bold text-ink">
                Skor Terbaik: {data.currentUserEntry.bestScore.toLocaleString("id-ID")}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-muted">
            {data.currentUserEntry.attempts} percobaan
          </span>
        </div>
      )}

      {loading && (
        <div role="status" aria-label="Memuat peringkat game" className="manga-panel divide-y divide-ink/10">
          {Array.from({ length: compact ? 3 : 5 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between p-4 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="h-7 w-7 bg-ink/15" />
                <div className="h-4 w-32 bg-ink/15" />
              </div>
              <div className="h-4 w-16 bg-ink/15" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="manga-panel-sm border-crimson p-5 text-center">
          <p className="text-sm font-semibold text-crimson">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-3 border-2 border-ink bg-crimson px-4 py-1.5 font-mono text-xs font-bold uppercase text-white"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!loading && !error && (!data || data.entries.length === 0) && (
        <div className="manga-panel-sm manga-halftone p-8 text-center">
          <p className="font-display text-base font-bold text-ink">
            Belum Ada Skor Tercatat
          </p>
          <p className="mt-1 text-xs text-muted">
            Jadilah pemain pertama yang mencatat rekor pada game ini!
          </p>
        </div>
      )}

      {!loading && !error && data && data.entries.length > 0 && (
        <div className="manga-panel divide-y-2 divide-ink/15">
          {data.entries.map((entry) => {
            const isMe = user?.id === entry.userId;
            return (
              <div
                key={`${entry.gameId}-${entry.userId}`}
                className={`flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5 ${
                  isMe ? "bg-crimson/5" : "bg-white"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center border-2 font-mono text-xs font-bold ${
                      entry.gameRank <= 3
                        ? "border-ink bg-crimson text-white"
                        : "border-ink bg-paper text-ink"
                    }`}
                  >
                    #{entry.gameRank}
                  </span>
                  <PlayerAvatar avatarUrl={entry.avatarUrl} size={36} />
                  <div>
                    <p className="font-display text-sm font-bold text-ink">
                      {entry.displayName || entry.username || "Pemain"}
                      {isMe && (
                        <span className="ml-1.5 font-mono text-[10px] uppercase text-crimson">
                          (Anda)
                        </span>
                      )}
                    </p>
                    <p className="font-mono text-[11px] text-muted">
                      @{entry.username || "pemain"} &middot; {entry.attempts} sesi
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      entry.verificationStatus === "verified"
                        ? "border-ink bg-ink text-paper"
                        : "border-ink/30 bg-paper text-muted"
                    }`}
                  >
                    {entry.verificationStatus === "verified"
                      ? "Terverifikasi Server"
                      : "Validasi Aturan"}
                  </span>
                  <span className="font-mono text-base font-bold text-crimson">
                    {entry.bestScore.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {compact ? (
        <div className="text-right">
          <Link
            href={`/peringkat/${gameSlug}`}
            className="font-mono text-xs font-semibold uppercase tracking-wider text-ink underline decoration-2 underline-offset-4 hover:text-crimson"
          >
            Lihat Peringkat Lengkap &rarr;
          </Link>
        </div>
      ) : (
        !loading &&
        !error &&
        data &&
        totalPages > 1 && (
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
        )
      )}
    </div>
  );
}

