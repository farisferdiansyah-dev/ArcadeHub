import Link from "next/link";
import { listCategories } from "@/services/categories";
import { listGames } from "@/services/games";
import { GameCatalog } from "@/components/GameCatalog";
import { GameArtwork } from "@/components/GameArtwork";
import { MangaCardMotion, MangaSection, MangaWordReveal } from "@/components/MangaMotion";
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
    <main className="mx-auto max-w-6xl space-y-16 px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      {/* Manga Splash Hero */}
      <section className="manga-panel manga-halftone relative overflow-hidden p-6 sm:p-10 lg:p-12">
        <div className="manga-speedlines pointer-events-none absolute inset-y-0 right-0 w-1/3 opacity-60" aria-hidden="true" />
        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="manga-kicker manga-kicker-red">VOL.01 // EDISI KURASI</span>
              <span className="border-2 border-ink bg-white px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink">
                {games.length} Game Terverifikasi
              </span>
            </div>

            <MangaWordReveal
              as="h1"
              text="Mainkan game klasik pilihan, langsung di browser."
              className="font-display text-4xl font-bold leading-[1.06] tracking-tight text-ink sm:text-5xl lg:text-6xl"
            />

            <p className="max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              ArcadeHub mengkurasi game web sumber terbuka yang legal, ringan, dan bebas gangguan—siap dimainkan dalam satu klik.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/#catalog"
                className="inline-flex items-center border-2 border-ink bg-crimson px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson-dark"
              >
                Jelajahi Katalog Game &rarr;
              </Link>
              <Link
                href="/lisensi"
                className="inline-flex items-center border-2 border-ink bg-white px-5 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-stone"
              >
                Kredit &amp; Lisensi
              </Link>
            </div>
          </div>

          {/* 4-Panel Manga Cover Mosaic */}
          <div className="grid grid-cols-2 gap-3 lg:col-span-5">
            {games.slice(0, 4).map((g, idx) => {
              const loc = getLocalizedGameText(g.slug, g.title, g.description);
              return (
                <MangaCardMotion key={g.id} index={idx}>
                  <Link
                    href={`/games/${g.slug}`}
                    aria-label={loc.title}
                    className="group relative block overflow-hidden border-2 border-ink bg-ink shadow-manga-sm transition-shadow hover:shadow-manga-red"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <GameArtwork
                        slug={g.slug}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    <span className="absolute bottom-1.5 right-1.5 border border-ink bg-paper px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-ink">
                      0{idx + 1}
                    </span>
                  </Link>
                </MangaCardMotion>
              );
            })}
          </div>
        </div>
      </section>

      {/* Asymmetric Manga Spread: Game Pilihan */}
      {!loadError && featuredPrimary && (
        <MangaSection className="space-y-6 border-t-2 border-ink pt-12">
          <div className="flex items-end justify-between">
            <div>
              <span className="manga-kicker">CH.01 // SOROTAN UTAMA</span>
              <MangaWordReveal
                as="h2"
                text="Game Pilihan"
                className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Primary Lead Panel (7 cols) */}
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
                <MangaCardMotion index={0} className="lg:col-span-7">
                  <Link
                    href={`/games/${featuredPrimary.slug}`}
                    className="group flex h-full flex-col border-2 border-ink bg-white shadow-manga transition-shadow hover:shadow-manga-red"
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b-2 border-ink bg-ink">
                      <GameArtwork
                        slug={featuredPrimary.slug}
                        className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <span className="absolute left-3 top-3 border-2 border-ink bg-crimson px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                        PANEL 01
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-6">
                      <div>
                        <p className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-crimson">
                          01 / {cat}
                        </p>
                        <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink transition-colors group-hover:text-crimson">
                          {loc.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted">
                          {loc.description}
                        </p>
                      </div>
                      <div className="mt-5 border-t-2 border-ink/15 pt-3 font-mono text-xs font-bold uppercase tracking-wider text-ink group-hover:text-crimson">
                        Mainkan Sekarang &rarr;
                      </div>
                    </div>
                  </Link>
                </MangaCardMotion>
              );
            })()}

            {/* Secondary Panel (5 cols) */}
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
                  <MangaCardMotion index={1} className="lg:col-span-5">
                    <Link
                      href={`/games/${featuredSecondary.slug}`}
                      className="manga-halftone group flex h-full flex-col border-2 border-ink bg-stone shadow-manga transition-shadow hover:shadow-manga-red"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden border-b-2 border-ink bg-ink">
                        <GameArtwork
                          slug={featuredSecondary.slug}
                          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <span className="absolute left-3 top-3 border-2 border-ink bg-paper px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                          PANEL 02
                        </span>
                      </div>
                      <div className="flex flex-1 flex-col justify-between bg-white/90 p-6">
                        <div>
                          <p className="font-mono text-xs font-semibold uppercase tracking-[0.1em] text-muted">
                            02 / {cat}
                          </p>
                          <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-ink transition-colors group-hover:text-crimson">
                            {loc.title}
                          </h3>
                          <p className="mt-2 text-sm leading-relaxed text-muted">
                            {loc.description}
                          </p>
                        </div>
                        <div className="mt-5 border-t-2 border-ink/15 pt-3 font-mono text-xs font-bold uppercase tracking-wider text-ink group-hover:text-crimson">
                          Mainkan &rarr;
                        </div>
                      </div>
                    </Link>
                  </MangaCardMotion>
                );
              })()}
          </div>
        </MangaSection>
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
