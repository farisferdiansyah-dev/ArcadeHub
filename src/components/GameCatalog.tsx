"use client";

import { useMemo, useState } from "react";
import { Category, Game } from "@/types";
import { listGames } from "@/services/games";
import { CATEGORY_LABELS_ID, getLocalizedGameText } from "@/lib/gameGuides";
import { GameCard } from "./GameCard";

interface GameCatalogProps {
  initialGames: Game[];
  categories: Category[];
  initialError?: string | null;
}

export function GameCatalog({
  initialGames,
  categories,
  initialError = null,
}: GameCatalogProps) {
  const [games, setGames] = useState<Game[]>(initialGames);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  const publishedGames = useMemo(
    () => games.filter((g) => g.isPublished),
    [games]
  );

  const hasActiveFilters = searchQuery.trim().length > 0 || selectedCategory.length > 0;

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedGames.filter((game) => {
      const localized = getLocalizedGameText(game.slug, game.title, game.description);
      const matchesTitle =
        q.length === 0 ||
        localized.title.toLowerCase().includes(q) ||
        game.title.toLowerCase().includes(q);
      const matchesCategory =
        selectedCategory.length === 0 || game.category?.slug === selectedCategory;
      return matchesTitle && matchesCategory;
    });
  }, [publishedGames, searchQuery, selectedCategory]);

  function handleClearFilters() {
    setSearchQuery("");
    setSelectedCategory("");
  }

  async function handleRetry() {
    setIsLoading(true);
    setError(null);
    try {
      const freshGames = await listGames();
      setGames(freshGames);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat katalog game dari server."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section id="catalog" className="scroll-mt-20 space-y-8 border-t border-rule pt-12">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
            Indeks Koleksi
          </p>
          <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
            Katalog Game
          </h2>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <label htmlFor="game-search" className="sr-only">
            Cari Game
          </label>
          <input
            id="game-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari Game..."
            className="w-full border-b border-ink/40 bg-transparent px-1 py-2 text-sm text-ink placeholder-muted focus:border-vermilion focus:outline-none sm:w-64"
          />
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="border border-rule bg-white px-3.5 py-2 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-ink"
            >
              Hapus Filter
            </button>
          )}
        </div>
      </div>

      {/* Horizontal Underline Category Tabs */}
      <div
        className="flex items-center gap-6 overflow-x-auto border-b border-rule pb-px"
        role="group"
        aria-label="Filter berdasarkan kategori"
      >
        <button
          type="button"
          onClick={() => setSelectedCategory("")}
          className={`shrink-0 border-b-2 pb-3 text-sm font-medium transition-colors ${
            selectedCategory === ""
              ? "border-vermilion text-ink"
              : "border-transparent text-muted hover:text-ink"
          }`}
        >
          Semua ({publishedGames.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`shrink-0 border-b-2 pb-3 text-sm font-medium transition-colors ${
              selectedCategory === cat.slug
                ? "border-vermilion text-ink"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {CATEGORY_LABELS_ID[cat.slug] || cat.name}
          </button>
        ))}
      </div>

      {/* Loading State */}
      {isLoading && (
        <div
          role="status"
          aria-label="Memuat"
          className="grid grid-cols-1 gap-6 sm:grid-cols-2"
        >
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse border border-rule bg-stone"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div
          role="alert"
          className="border border-vermilion/40 bg-white p-8 text-center"
        >
          <p className="text-sm font-medium text-vermilion">{error}</p>
          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 bg-ink px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-paper transition-colors hover:bg-vermilion"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Empty / Zero-Result State */}
      {!isLoading && !error && filteredGames.length === 0 && (
        <div className="border border-rule bg-white p-12 text-center">
          <p className="font-display text-lg font-bold text-ink">Game tidak ditemukan</p>
          <p className="mt-1.5 text-sm text-muted">
            {hasActiveFilters
              ? "Tidak ada game yang cocok dengan kata kunci atau kategori yang dipilih."
              : "Belum ada game yang tersedia saat ini."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 bg-vermilion px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-ink"
            >
              Hapus Filter
            </button>
          )}
        </div>
      )}

      {/* Editorial 2-Column Gallery */}
      {!isLoading && !error && filteredGames.length > 0 && (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          {filteredGames.map((game, idx) => (
            <GameCard key={game.id} game={game} index={idx} />
          ))}
        </div>
      )}
    </section>
  );
}
