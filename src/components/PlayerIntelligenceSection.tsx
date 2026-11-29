"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Game, GameHistory } from "@/types";
import { CATEGORY_LABELS_ID, getLocalizedGameText } from "@/lib/gameGuides";
import { GameArtwork } from "@/components/GameArtwork";
import { MangaCardMotion, MangaSection, MangaWordReveal } from "@/components/MangaMotion";
import {
  analyzePlayer,
  IntelligenceCatalogInput,
  IntelligenceHistoryInput,
  PlayerAnalyticsOutput,
  RecommendationOutput,
  recommendGames,
} from "@/services/intelligence";

interface PlayerIntelligenceSectionProps {
  history: GameHistory[];
  favorites: Game[];
  catalog: Game[];
  dataLoading: boolean;
}

function formatDurationId(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) return `${hours}j ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}d`;
  return `${secs}d`;
}

function formatCategoryLabel(slug: string): string {
  if (!slug) return "Belum ada";
  return CATEGORY_LABELS_ID[slug] || slug;
}

export function PlayerIntelligenceSection({
  history,
  favorites,
  catalog,
  dataLoading,
}: PlayerIntelligenceSectionProps) {
  const [analytics, setAnalytics] = useState<PlayerAnalyticsOutput | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationOutput[]>([]);
  const [engineUsed, setEngineUsed] = useState<"wasm" | "typescript" | null>(null);
  const [engineLoading, setEngineLoading] = useState(true);
  const [engineError, setEngineError] = useState<string | null>(null);

  const catalogById = useMemo(() => {
    const map = new Map<string, Game>();
    for (const g of catalog) {
      map.set(g.id, g);
    }
    return map;
  }, [catalog]);

  useEffect(() => {
    if (dataLoading) return;
    let mounted = true;
    setEngineLoading(true);
    setEngineError(null);

    const historyInput: IntelligenceHistoryInput[] = history.map((h) => {
      const catGame = catalogById.get(h.gameId);
      return {
        game_id: h.gameId,
        slug: h.game?.slug || catGame?.slug || h.gameId,
        category_slug: h.game?.category?.slug || catGame?.category?.slug || "",
        play_count: h.playCount,
        best_score: h.bestScore,
        last_score: h.lastScore,
        played_seconds: h.playedSeconds,
      };
    });

    const favoriteCategories: string[] = favorites
      .map((f) => f.category?.slug || catalogById.get(f.id)?.category?.slug || "")
      .filter((s) => s.length > 0);

    const catalogInput: IntelligenceCatalogInput[] = catalog.map((g) => ({
      game_id: g.id,
      slug: g.slug,
      category_slug: g.category?.slug || "",
    }));

    Promise.all([
      analyzePlayer({
        history: historyInput,
        favoriteCategories,
      }),
      recommendGames({
        catalog: catalogInput,
        history: historyInput,
        favoriteCategories,
      }),
    ])
      .then(([analyticsRes, recsRes]) => {
        if (!mounted) return;
        setAnalytics(analyticsRes.result);
        setRecommendations(recsRes.recommendations);
        setEngineUsed(analyticsRes.engine);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setEngineError(
          err instanceof Error ? err.message : "Gagal memproses analisis pemain."
        );
      })
      .finally(() => {
        if (mounted) setEngineLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [history, favorites, catalog, catalogById, dataLoading]);

  const isLoading = dataLoading || engineLoading;

  return (
    <div className="space-y-12">
      {/* 1. Analisis Pemain */}
      <MangaSection
        ariaLabelledBy="analisis-pemain-heading"
        className="space-y-6 border-b-2 border-ink pb-12"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="manga-kicker manga-kicker-red">STATISTIK AKTUAL</span>
            <MangaWordReveal
              as="h2"
              id="analisis-pemain-heading"
              text="Analisis Pemain"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
            />
          </div>

          {!isLoading && engineUsed && (
            <p
              data-testid="intelligence-engine-badge"
              className="border-2 border-ink bg-white px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink shadow-manga-sm"
            >
              Mesin: {engineUsed === "wasm" ? "C++20 WebAssembly" : "TypeScript Fallback"}
            </p>
          )}
        </div>

        {engineError ? (
          <div role="alert" className="manga-panel-sm border-crimson p-5 text-sm font-medium text-crimson">
            {engineError}
          </div>
        ) : isLoading ? (
          <div role="status" className="manga-panel-sm manga-halftone p-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
              Menghitung analisis permainan...
            </p>
          </div>
        ) : !analytics || analytics.total_play_count === 0 ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="manga-panel-sm p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Total Permainan
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">0</p>
              </div>
              <div className="manga-panel-sm p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Total Waktu Bermain
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">0d</p>
              </div>
              <div className="manga-panel-sm p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Game Unik Dimainkan
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">0</p>
              </div>
              <div className="manga-panel-sm p-4">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Tingkat Aktivitas
                </p>
                <p className="mt-2 font-display text-lg font-bold text-ink">
                  {analytics?.engagement_tier || "Pemula"}
                </p>
              </div>
            </div>
            <div className="manga-panel-sm manga-halftone p-6 text-sm text-muted">
              Belum ada data sesi bermain untuk dianalisis. Mainkan salah satu game untuk melihat
              rata-rata skor, skor tertinggi, dan kategori favorit Anda.
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="manga-panel-sm p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Total Permainan
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">
                  {analytics.total_play_count.toLocaleString("id-ID")}
                </p>
              </div>

              <div className="manga-panel-sm p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Total Waktu Bermain
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">
                  {formatDurationId(analytics.total_played_seconds)}
                </p>
              </div>

              <div className="manga-panel-sm p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Game Unik Dimainkan
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-ink">
                  {analytics.unique_games_played.toLocaleString("id-ID")}
                </p>
              </div>

              <div className="border-2 border-ink bg-white p-5 shadow-manga-red">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-crimson">
                  Skor Tertinggi
                </p>
                <p className="mt-2 font-display text-3xl font-bold text-crimson">
                  {analytics.max_best_score.toLocaleString("id-ID")}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="manga-panel-sm p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Rata-rata Skor
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">
                  {analytics.avg_best_score.toLocaleString("id-ID", {
                    maximumFractionDigits: 1,
                  })}
                </p>
              </div>

              <div className="manga-panel-sm p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Kategori Favorit
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">
                  {formatCategoryLabel(analytics.favorite_category_slug)}
                </p>
              </div>

              <div className="manga-panel-sm manga-halftone p-5">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Tingkat Aktivitas
                </p>
                <p className="mt-2 font-display text-2xl font-bold text-ink">
                  {analytics.engagement_tier}
                </p>
              </div>
            </div>
          </div>
        )}
      </MangaSection>

      {/* 2. Rekomendasi Untukmu */}
      <MangaSection
        ariaLabelledBy="rekomendasi-untukmu-heading"
        className="space-y-6 border-b-2 border-ink pb-12"
      >
        <div>
          <span className="manga-kicker">PILIHAN PERSONAL</span>
          <MangaWordReveal
            as="h2"
            id="rekomendasi-untukmu-heading"
            text="Rekomendasi Untukmu"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          />
        </div>

        {engineError ? (
          <div role="alert" className="manga-panel-sm border-crimson p-5 text-sm font-medium text-crimson">
            {engineError}
          </div>
        ) : isLoading ? (
          <div role="status" className="manga-panel-sm manga-halftone p-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
              Menyiapkan rekomendasi game...
            </p>
          </div>
        ) : recommendations.length === 0 ? (
          <div className="manga-panel-sm p-8 text-center">
            <p className="font-display text-base font-bold text-ink">
              Belum ada rekomendasi tersedia
            </p>
            <p className="mt-1 text-sm text-muted">
              Katalog game sedang kosong atau belum dapat dimuat.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {recommendations.slice(0, 4).map((rec, idx) => {
              const catalogGame = catalogById.get(rec.game_id);
              const localized = getLocalizedGameText(
                rec.slug,
                catalogGame?.title || rec.slug,
                catalogGame?.description || ""
              );
              const categoryLabel = formatCategoryLabel(rec.category_slug);

              return (
                <MangaCardMotion key={rec.game_id} index={idx} className="h-full">
                  <Link
                    href={`/games/${rec.slug}`}
                    className="group flex h-full flex-col border-2 border-ink bg-white shadow-manga transition-shadow hover:shadow-manga-red"
                  >
                    <div className="aspect-[16/9] w-full overflow-hidden border-b-2 border-ink bg-ink">
                      <GameArtwork
                        slug={rec.slug}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col p-5">
                      <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em]">
                        <span className="font-semibold text-muted">{categoryLabel}</span>
                        <span className="border border-ink bg-paper px-1.5 py-0.5 font-bold text-crimson">
                          Skor {rec.score.toFixed(2)}
                        </span>
                      </div>

                      <h3 className="font-display text-lg font-bold tracking-tight text-ink transition-colors group-hover:text-crimson">
                        {localized.title}
                      </h3>

                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {rec.reason}
                      </p>

                      <div className="mt-4 border-t-2 border-ink/15 pt-3 font-mono text-xs font-bold uppercase tracking-wider text-ink transition-colors group-hover:text-crimson">
                        Mainkan &rarr;
                      </div>
                    </div>
                  </Link>
                </MangaCardMotion>
              );
            })}
          </div>
        )}
      </MangaSection>
    </div>
  );
}
