import Link from "next/link";
import { Game } from "@/types";
import { CATEGORY_LABELS_ID, getLocalizedGameText } from "@/lib/gameGuides";
import { GameArtwork } from "./GameArtwork";

interface GameCardProps {
  game: Game;
  index?: number;
}

export function GameCard({ game, index }: GameCardProps) {
  const localized = getLocalizedGameText(game.slug, game.title, game.description);
  const categoryLabel =
    (game.category?.slug && CATEGORY_LABELS_ID[game.category.slug]) ||
    game.category?.name ||
    "Arkade";

  const indexStr = typeof index === "number" ? String(index + 1).padStart(2, "0") : null;

  return (
    <Link
      href={`/games/${game.slug}`}
      className="group flex flex-col border border-rule bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-ink"
    >
      <div className="aspect-[16/9] w-full overflow-hidden bg-ink">
        <GameArtwork
          slug={game.slug}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
          <span>
            {indexStr ? `${indexStr} / ` : ""}
            {categoryLabel}
          </span>
          <span>{game.license}</span>
        </div>

        <h3 className="font-display text-lg font-bold tracking-tight text-ink transition-colors group-hover:text-vermilion">
          {localized.title}
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
          {localized.description}
        </p>

        <div className="mt-4 pt-3 border-t border-rule/70 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors group-hover:text-vermilion">
          Mainkan &rarr;
        </div>
      </div>
    </Link>
  );
}
