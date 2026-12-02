"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MangaSection, MangaWordReveal } from "@/components/MangaMotion";
import { PlayerLevelBadge, LevelProgressBar } from "@/components/PlayerLevelBadge";
import { PlayerTierBadge } from "@/components/PlayerTierBadge";
import { computePlayerLevel } from "@/lib/progression";
import { getPlayerCompetitiveSummary } from "@/services/leaderboard";
import { PlayerCompetitiveSummary } from "@/types";

const XP_REASON_LABELS: Record<string, string> = {
  activity_session: "Aktivitas Bermain",
  verified_score_bonus: "Bonus Skor Terverifikasi",
  first_game_bonus: "Bonus Game Pertama",
  adjustment: "Penyesuaian XP",
};

export function ProfileRankingSection({ userId }: { userId: string }) {
  const [summary, setSummary] = useState<PlayerCompetitiveSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPlayerCompetitiveSummary(userId)
      .then((res) => {
        if (active) setSummary(res);
      })
      .catch(() => {
        if (active) setSummary(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  return (
    <MangaSection className="space-y-6 border-b-2 border-ink pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="manga-kicker manga-kicker-red">PERINGKAT &amp; PROGRES XP</span>
          <MangaWordReveal
            as="h2"
            text="Status Kompetitif Pemain"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/progres"
            className="border-2 border-ink bg-crimson px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark"
          >
            Misi &amp; Pencapaian &rarr;
          </Link>
          <Link
            href="/peringkat"
            className="border-2 border-ink bg-white px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-colors hover:bg-crimson hover:text-white"
          >
            Papan Peringkat &rarr;
          </Link>
        </div>
      </div>

      {loading ? (
        <div role="status" className="manga-panel p-6 animate-pulse space-y-4">
          <div className="h-6 w-48 bg-ink/15" />
          <div className="h-3 w-full bg-ink/10" />
        </div>
      ) : summary ? (
        <div className="space-y-6">
          {/* Summary Stats Grid */}
          <div className="manga-panel space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <PlayerLevelBadge level={computePlayerLevel(summary.totalXp).level} size="md" />
                <PlayerTierBadge tier={summary.tier.id} size="md" />
              </div>
              <div className="grid grid-cols-3 gap-5 font-mono text-xs">
                <div>
                  <p className="text-muted">Peringkat Global</p>
                  <p className="mt-0.5 text-lg font-bold text-crimson">
                    {summary.globalRank ? `#${summary.globalRank}` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Total Poin</p>
                  <p className="mt-0.5 text-lg font-bold text-ink">
                    {summary.totalPoints.toLocaleString("id-ID")}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Total Sesi</p>
                  <p className="mt-0.5 text-lg font-bold text-ink">
                    {summary.gamesPlayed}
                  </p>
                </div>
              </div>
            </div>

            <LevelProgressBar totalXp={summary.totalXp} />
          </div>

          {/* Per-Game Rankings */}
          {summary.gameRankings.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                Peringkat Per Game
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {summary.gameRankings.map((g) => (
                  <Link
                    key={g.gameId}
                    href={`/peringkat/${g.gameSlug}`}
                    className="manga-panel-sm flex items-center justify-between p-4 transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
                  >
                    <div>
                      <p className="font-display text-base font-bold text-ink">
                        {g.gameTitle}
                      </p>
                      <p className="font-mono text-xs text-muted">
                        Terbaik: <strong className="text-ink">{g.bestScore.toLocaleString("id-ID")}</strong> &middot; {g.attempts} sesi
                      </p>
                    </div>
                    <span className="border-2 border-ink bg-crimson px-2.5 py-1 font-mono text-xs font-bold text-white">
                      #{g.gameRank}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Recent XP Ledger (Achievement-ready progression feed) */}
          {summary.recentXpTransactions.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-muted">
                Riwayat Perolehan XP Terbaru
              </h3>
              <div className="manga-panel divide-y divide-ink/10">
                {summary.recentXpTransactions.slice(0, 5).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between px-4 py-3 font-mono text-xs"
                  >
                    <span className="text-ink">
                      {XP_REASON_LABELS[tx.reason] || tx.reason}
                    </span>
                    <div className="flex items-center gap-4">
                      <strong className="text-crimson">+{tx.amount} XP</strong>
                      <span className="text-muted">
                        {new Date(tx.createdAt).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </MangaSection>
  );
}

