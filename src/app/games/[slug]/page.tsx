import Link from "next/link";
import { notFound } from "next/navigation";
import { getGameBySlug } from "@/services/games";
import { GamePlayer } from "@/components/GamePlayer";
import { FavoriteButton } from "@/components/FavoriteButton";
import { GameLeaderboardView } from "@/components/GameLeaderboardView";
import { MangaSection, MangaWordReveal } from "@/components/MangaMotion";
import { CATEGORY_LABELS_ID, GAME_GUIDES, getLocalizedGameText } from "@/lib/gameGuides";

export const dynamic = "force-dynamic";

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await getGameBySlug(slug);

  if (!game) {
    notFound();
  }

  const categoryLabel =
    (game.category?.slug && CATEGORY_LABELS_ID[game.category.slug]) ||
    game.category?.name ||
    "Arkade";

  const guide = GAME_GUIDES[game.slug];
  const localized = getLocalizedGameText(game.slug, game.title, game.description);

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <Link
          href="/#catalog"
          className="inline-flex items-center border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson hover:text-white"
        >
          &larr; Kembali ke Katalog Game
        </Link>
      </div>

      {/* Manga Issue Title Header */}
      <header className="manga-panel manga-halftone space-y-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs uppercase tracking-[0.1em]">
          <span className="manga-kicker manga-kicker-red">{categoryLabel}</span>
          <span className="border-2 border-ink bg-white px-2.5 py-0.5 text-[11px] font-semibold text-ink">
            Lisensi {game.license}
          </span>
        </div>

        <MangaWordReveal
          as="h1"
          text={localized.title}
          className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl"
        />

        <p className="max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
          {localized.description}
        </p>

        <div className="pt-2">
          <FavoriteButton gameId={game.id} />
        </div>
      </header>

      {/* Dark Ink Theater Player Stage */}
      <GamePlayer game={game} />

      {/* Per-Game Competitive Leaderboard */}
      <MangaSection className="space-y-5 border-t-2 border-ink pt-10">
        <div>
          <span className="manga-kicker manga-kicker-red">PAPAN PERINGKAT GAME</span>
          <MangaWordReveal
            as="h2"
            text={`Skor Tertinggi — ${localized.title}`}
            className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          />
        </div>
        <GameLeaderboardView gameSlug={game.slug} compact />
      </MangaSection>

      {/* Manga 2-Column Specification Sheet: Cara Bermain */}
      {guide && (
        <MangaSection className="space-y-6 border-t-2 border-ink pt-10">
          <div>
            <span className="manga-kicker">PANDUAN SINGKAT</span>
            <MangaWordReveal
              as="h2"
              text="Cara Bermain"
              className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 text-sm md:grid-cols-2">
            <div className="manga-panel-sm space-y-5 p-6">
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-crimson">
                  01 / Tujuan Permainan
                </h3>
                <p className="mt-2 leading-relaxed text-ink">{guide.objective}</p>
              </div>

              <div className="border-t-2 border-ink/15 pt-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-muted">
                  02 / Aturan Dasar
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed text-muted">
                  {guide.rules.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t-2 border-ink/15 pt-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-muted">
                  03 / Cara Mendapatkan Skor
                </h3>
                <p className="mt-2 leading-relaxed text-muted">{guide.scoring}</p>
              </div>
            </div>

            <div className="manga-panel-sm space-y-5 p-6">
              <div>
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-muted">
                  04 / Kontrol
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed text-ink">
                  {guide.controls.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t-2 border-ink/15 pt-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-muted">
                  05 / Kondisi Menang
                </h3>
                <p className="mt-2 leading-relaxed text-muted">{guide.winCondition}</p>
              </div>

              <div className="border-t-2 border-ink/15 pt-5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-crimson">
                  06 / Kondisi Game Over
                </h3>
                <p className="mt-2 leading-relaxed text-ink">{guide.gameOverCondition}</p>
              </div>
            </div>
          </div>
        </MangaSection>
      )}

      {/* Manga Attribution Strip */}
      <section className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-6 text-xs text-muted">
        <p>
          Karya: <span className="font-semibold text-ink">{game.author}</span> &middot; Lisensi {game.license}
        </p>
        <Link
          href="/lisensi"
          className="font-mono font-semibold uppercase tracking-wider text-ink underline decoration-2 underline-offset-4 transition-colors hover:text-crimson"
        >
          Lihat Kredit &amp; Lisensi &rarr;
        </Link>
      </section>
    </main>
  );
}
