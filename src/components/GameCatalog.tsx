"use client";

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Category, Game } from "@/types";
import { listGames } from "@/services/games";
import { CATEGORY_LABELS_ID, getLocalizedGameText } from "@/lib/gameGuides";
import { GameCard } from "./GameCard";
import { MangaSection, MangaWordReveal } from "./MangaMotion";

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
    <MangaSection
      id="catalog"
      className="scroll-mt-20 space-y-8 border-t-2 border-ink pt-12"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="manga-kicker">CH.02 // INDEKS KOLEKSI</span>
          <MangaWordReveal
            as="h2"
            text="Katalog Game"
            className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
          />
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
            className="w-full border-2 border-ink bg-white px-3.5 py-2 text-sm font-medium text-ink placeholder-muted shadow-manga-sm focus:border-crimson focus:outline-none sm:w-64"
          />
          {hasActiveFilters && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleClearFilters}
              className="border-2 border-ink bg-paper px-3.5 py-2 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-colors hover:bg-ink hover:text-paper"
            >
              Hapus Filter
            </motion.button>
          )}
        </div>
      </div>

      {/* Manga Chapter Category Tabs */}
      <div
        className="flex items-center gap-2.5 overflow-x-auto pb-2"
        role="group"
        aria-label="Filter berdasarkan kategori"
      >
        <button
          type="button"
          onClick={() => setSelectedCategory("")}
          className={`shrink-0 border-2 border-ink px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-all ${
            selectedCategory === ""
              ? "bg-ink text-paper shadow-manga-red"
              : "bg-white text-ink hover:bg-stone"
          }`}
        >
          Semua ({publishedGames.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.slug)}
            className={`shrink-0 border-2 border-ink px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider transition-all ${
              selectedCategory === cat.slug
                ? "bg-crimson text-white shadow-manga-sm"
                : "bg-white text-ink hover:bg-stone"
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
              className="manga-halftone h-72 animate-pulse border-2 border-ink bg-stone"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div
          role="alert"
          className="manga-panel border-crimson p-8 text-center"
        >
          <p className="text-sm font-semibold text-crimson">{error}</p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={handleRetry}
            className="mt-4 border-2 border-ink bg-ink px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper shadow-manga-red transition-colors hover:bg-crimson"
          >
            Coba Lagi
          </motion.button>
        </div>
      )}

      {/* Empty / Zero-Result State */}
      {!isLoading && !error && filteredGames.length === 0 && (
        <div className="manga-panel manga-halftone p-12 text-center">
          <p className="font-display text-lg font-bold text-ink">Game tidak ditemukan</p>
          <p className="mt-1.5 text-sm text-muted">
            {hasActiveFilters
              ? "Tidak ada game yang cocok dengan kata kunci atau kategori yang dipilih."
              : "Belum ada game yang tersedia saat ini."}
          </p>
          {hasActiveFilters && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleClearFilters}
              className="mt-5 border-2 border-ink bg-crimson px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark"
            >
              Hapus Filter
            </motion.button>
          )}
        </div>
      )}

      {/* Manga 2-Column Panel Gallery */}
      {!isLoading && !error && filteredGames.length > 0 && (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          {filteredGames.map((game, idx) => (
            <GameCard key={game.id} game={game} index={idx} />
          ))}
        </div>
      )}
    </MangaSection>
  );
}
