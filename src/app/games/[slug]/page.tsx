import Link from "next/link";
import { notFound } from "next/navigation";
import { getGameBySlug } from "@/services/games";
import { GamePlayer } from "@/components/GamePlayer";
import { FavoriteButton } from "@/components/FavoriteButton";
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
          className="inline-flex items-center font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-vermilion"
        >
          &larr; Kembali ke Katalog Game
        </Link>
      </div>

      {/* Editorial Header */}
      <header className="space-y-4 border-b border-rule pb-8">
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.1em] text-muted">
          <span className="text-vermilion">{categoryLabel}</span>
          <span>&middot;</span>
          <span>Lisensi {game.license}</span>
        </div>

        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl">
          {localized.title}
        </h1>

        <p className="max-w-3xl text-base leading-relaxed text-muted sm:text-lg">
          {localized.description}
        </p>

        <div className="pt-2">
          <FavoriteButton gameId={game.id} />
        </div>
      </header>

      {/* Dark Theater Player Stage */}
      <GamePlayer game={game} />

      {/* Editorial 2-Column Specification Sheet: Cara Bermain */}
      {guide && (
        <section className="space-y-6 border-t border-rule pt-10">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
              Panduan Singkat
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
              Cara Bermain
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-x-12 gap-y-8 border-t border-rule pt-6 text-sm md:grid-cols-2">
            <div className="space-y-6">
              <div>
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-vermilion">
                  01 / Tujuan Permainan
                </h3>
                <p className="mt-2 leading-relaxed text-ink">{guide.objective}</p>
              </div>

              <div className="border-t border-rule pt-5">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  02 / Aturan Dasar
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed text-muted">
                  {guide.rules.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-rule pt-5">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  03 / Cara Mendapatkan Skor
                </h3>
                <p className="mt-2 leading-relaxed text-muted">{guide.scoring}</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  04 / Kontrol
                </h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 leading-relaxed text-ink">
                  {guide.controls.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-rule pt-5">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  05 / Kondisi Menang
                </h3>
                <p className="mt-2 leading-relaxed text-muted">{guide.winCondition}</p>
              </div>

              <div className="border-t border-rule pt-5">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-vermilion">
                  06 / Kondisi Game Over
                </h3>
                <p className="mt-2 leading-relaxed text-ink">{guide.gameOverCondition}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Quiet Attribution Strip */}
      <section className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-6 text-xs text-muted">
        <p>
          Karya: <span className="font-medium text-ink">{game.author}</span> &middot; Lisensi {game.license}
        </p>
        <Link
          href="/lisensi"
          className="font-mono uppercase tracking-wider text-ink underline decoration-rule underline-offset-4 transition-colors hover:text-vermilion hover:decoration-vermilion"
        >
          Lihat Kredit &amp; Lisensi &rarr;
        </Link>
      </section>
    </main>
  );
}
