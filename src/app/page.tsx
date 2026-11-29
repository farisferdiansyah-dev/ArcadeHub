import Link from "next/link";
import { listCategories } from "@/services/categories";
import { listGames } from "@/services/games";
import { GameCatalog } from "@/components/GameCatalog";
import { GameArtwork } from "@/components/GameArtwork";
import { CATEGORY_LABELS_ID, getLocalizedGameText } from "@/lib/gameGuides";
import { Category, Game } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let games: Game[] = [];
  let categories: Category[] = [];
  let loadError: string | null = null;

  try {
    [games, categories] = await Promise.all([listGames(), listCategories()]);
  } catch (err: unknown) {
    loadError =
      err instanceof Error ? err.message : "Gagal memuat katalog game dari server.";
  }

  const featuredPrimary = games[0] || null;
  const featuredSecondary = games[1] || null;

  return (
    <main className="mx-auto max-w-6xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
      {/* Editorial Hero */}
      <section className="animate-enter grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-vermilion">
            Edisi Kurasi &middot; {games.length} Game Terverifikasi
          </p>
          <h1 className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Mainkan game klasik pilihan, langsung di browser.
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            ArcadeHub mengkurasi game web sumber terbuka yang legal, ringan, dan bebas gangguan—siap dimainkan dalam satu klik.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/#catalog"
              className="inline-flex items-center bg-vermilion px-6 py-3 font-mono text-xs font-medium uppercase tracking-wider text-white transition-all hover:bg-ink active:translate-y-px"
            >
              Jelajahi Katalog Game
            </Link>
            <Link
              href="/lisensi"
              className="inline-flex items-center border border-rule bg-white px-5 py-3 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-ink"
            >
              Kredit &amp; Lisensi
            </Link>
          </div>
        </div>

        {/* Meaningful Interactive Artwork Mosaic */}
        <div className="grid grid-cols-2 gap-3 lg:col-span-5">
          {games.slice(0, 4).map((g) => {
            const loc = getLocalizedGameText(g.slug, g.title, g.description);
            return (
              <Link
                key={g.id}
                href={`/games/${g.slug}`}
                aria-label={loc.title}
                className="group overflow-hidden border border-rule bg-ink transition-transform duration-200 hover:-translate-y-0.5 hover:border-vermilion"
              >
                <div className="aspect-[16/10] w-full overflow-hidden">
                  <GameArtwork
                    slug={g.slug}
                    className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Asymmetric Editorial Featured Games (Rotatable via games[0], games[1]) */}
      {!loadError && featuredPrimary && (
        <section className="space-y-6 border-t border-rule pt-12">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
                Sorotan Utama
              </p>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
                Game Pilihan
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Primary Lead Spotlight (7 cols) */}
            {(() => {
              const loc = getLocalizedGameText(
                featuredPrimary.slug,
                featuredPrimary.title,
                featuredPrimary.description
              );
              const cat =
                (featuredPrimary.category?.slug &&
                  CATEGORY_LABELS_ID[featuredPrimary.category.slug]) ||
                featuredPrimary.category?.name ||
                "Arkade";
              return (
                <Link
                  href={`/games/${featuredPrimary.slug}`}
                  className="group flex flex-col border border-rule bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-ink lg:col-span-7"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-ink">
                    <GameArtwork
                      slug={featuredPrimary.slug}
                      className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.1em] text-vermilion">
                        01 / {cat}
                      </p>
                      <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink transition-colors group-hover:text-vermilion">
                        {loc.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">
                        {loc.description}
                      </p>
                    </div>
                    <div className="mt-5 font-mono text-xs font-medium uppercase tracking-wider text-ink group-hover:text-vermilion">
                      Mainkan Sekarang &rarr;
                    </div>
                  </div>
                </Link>
              );
            })()}

            {/* Secondary Spotlight (5 cols) */}
            {featuredSecondary &&
              (() => {
                const loc = getLocalizedGameText(
                  featuredSecondary.slug,
                  featuredSecondary.title,
                  featuredSecondary.description
                );
                const cat =
                  (featuredSecondary.category?.slug &&
                    CATEGORY_LABELS_ID[featuredSecondary.category.slug]) ||
                  featuredSecondary.category?.name ||
                  "Arkade";
                return (
                  <Link
                    href={`/games/${featuredSecondary.slug}`}
                    className="group flex flex-col border border-rule bg-stone/60 transition-all duration-200 hover:-translate-y-0.5 hover:border-ink lg:col-span-5"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-ink">
                      <GameArtwork
                        slug={featuredSecondary.slug}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <p className="font-mono text-xs uppercase tracking-[0.1em] text-muted">
                          02 / {cat}
                        </p>
                        <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-ink transition-colors group-hover:text-vermilion">
                          {loc.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {loc.description}
                        </p>
                      </div>
                      <div className="mt-5 font-mono text-xs font-medium uppercase tracking-wider text-ink group-hover:text-vermilion">
                        Mainkan &rarr;
                      </div>
                    </div>
                  </Link>
                );
              })()}
          </div>
        </section>
      )}

      {/* Full Interactive Catalog */}
      <GameCatalog
        initialGames={games}
        categories={categories}
        initialError={loadError}
      />
    </main>
  );
}
