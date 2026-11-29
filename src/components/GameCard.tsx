"use client";

import Link from "next/link";
import { Game } from "@/types";
import { CATEGORY_LABELS_ID, getLocalizedGameText } from "@/lib/gameGuides";
import { GameArtwork } from "./GameArtwork";
import { MangaCardMotion } from "./MangaMotion";

interface GameCardProps {
  game: Game;
  index?: number;
}

export function GameCard({ game, index = 0 }: GameCardProps) {
  const localized = getLocalizedGameText(game.slug, game.title, game.description);
  const categoryLabel =
    (game.category?.slug && CATEGORY_LABELS_ID[game.category.slug]) ||
    game.category?.name ||
    "Arkade";

  const indexStr = String(index + 1).padStart(2, "0");

  return (
    <MangaCardMotion index={index} className="h-full">
      <Link
        href={`/games/${game.slug}`}
        className="group flex h-full flex-col border-2 border-ink bg-white shadow-manga transition-shadow duration-200 hover:shadow-manga-red"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden border-b-2 border-ink bg-ink">
          <GameArtwork
            slug={game.slug}
            className="h-full w-full transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <span className="absolute left-3 top-3 border border-ink bg-paper px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-ink">
            CH.{indexStr}
          </span>
        </div>

        <div className="flex flex-1 flex-col p-5">
          <div className="mb-2.5 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
            <span className="font-semibold text-crimson">{categoryLabel}</span>
            <span className="border border-ink/30 bg-paper px-1.5 py-0.5 text-[10px] text-ink">
              {game.license}
            </span>
          </div>

          <h3 className="font-display text-lg font-bold tracking-tight text-ink transition-colors group-hover:text-crimson">
            {localized.title}
          </h3>

          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {localized.description}
          </p>

          <div className="mt-4 flex items-center justify-between border-t-2 border-ink/15 pt-3 font-mono text-xs font-bold uppercase tracking-wider text-ink transition-colors group-hover:text-crimson">
            <span>Mainkan</span>
            <span aria-hidden="true">&rarr;</span>
          </div>
        </div>
      </Link>
    </MangaCardMotion>
  );
}
