"use client";

import { computePlayerLevel, PlayerLevelInfo } from "@/lib/progression";

export function PlayerLevelBadge({
  level,
  size = "sm",
}: {
  level: number;
  size?: "sm" | "md";
}) {
  const safeLevel = Math.max(1, Math.floor(level || 1));
  const pad = size === "md" ? "px-3 py-1 text-xs" : "px-2 py-0.5 text-[10px]";

  return (
    <span
      className={`inline-flex items-center border-2 border-ink bg-ink font-mono font-bold uppercase tracking-wider text-paper ${pad}`}
    >
      Lv. {safeLevel}
    </span>
  );
}

export function LevelProgressBar({
  totalXp,
  levelInfo,
}: {
  totalXp: number;
  levelInfo?: PlayerLevelInfo;
}) {
  const info = levelInfo ?? computePlayerLevel(totalXp);

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider">
        <span className="font-bold text-ink">
          Level {info.level} &middot; {info.currentXp.toLocaleString("id-ID")} XP
        </span>
        <span className="text-muted">
          {info.nextLevelMinXp !== null
            ? `${info.xpRequiredForNextLevel.toLocaleString("id-ID")} XP menuju Level ${info.level + 1}`
            : "Level Maksimum Tercapai"}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={info.progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progres Level ${info.level}`}
        className="h-3 w-full overflow-hidden border-2 border-ink bg-paper"
      >
        <div
          className="h-full bg-crimson transition-all duration-300"
          style={{ width: `${info.progressPercent}%` }}
        />
      </div>
    </div>
  );
}

