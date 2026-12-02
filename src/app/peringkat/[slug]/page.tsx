import Link from "next/link";
import { notFound } from "next/navigation";
import { getGameBySlug } from "@/services/games";
import { GAME_VALIDATION_RULES } from "@/lib/competitive";
import { getLocalizedGameText } from "@/lib/gameGuides";
import { GameLeaderboardView } from "@/components/GameLeaderboardView";
import { MangaWordReveal } from "@/components/MangaMotion";

export const dynamic = "force-dynamic";

export default async function GamePeringkatPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const rule = GAME_VALIDATION_RULES[slug];
  if (!rule) {
    notFound();
  }

  const game = await getGameBySlug(slug);
  const title = game
    ? getLocalizedGameText(game.slug, game.title, game.description).title
    : rule.title;

  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/peringkat"
          className="inline-flex items-center border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson hover:text-white"
        >
          &larr; Peringkat Global
        </Link>
        <Link
          href={`/games/${slug}`}
          className="inline-flex items-center border-2 border-ink bg-crimson px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-manga-sm hover:bg-crimson-dark"
        >
          Mainkan {rule.title} &rarr;
        </Link>
      </div>

      <header className="manga-panel manga-halftone space-y-3 p-6 sm:p-8">
        <span className="manga-kicker manga-kicker-red">PERINGKAT GAME</span>
        <MangaWordReveal
          as="h1"
          text={`Papan Peringkat — ${title}`}
          className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
        />
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          Daftar skor tertinggi yang memenuhi aturan validasi server untuk {rule.title} (kelipatan {rule.scoreStep}, batas wajar maks. {rule.maxScore.toLocaleString("id-ID")}).
        </p>
      </header>

      <GameLeaderboardView gameSlug={slug} />
    </main>
  );
}

