"use client";

import { computePlayerTier, PLAYER_TIERS } from "@/lib/competitive";
import { PlayerTierId, PlayerTierInfo } from "@/types";

const TIER_STYLES: Record<PlayerTierId, string> = {
  rookie: "border-ink bg-paper text-ink",
  bronze: "border-ink bg-[#EFE7D6] text-ink",
  silver: "border-ink bg-[#E7E6E2] text-ink",
  gold: "border-ink bg-[#F5E6B8] text-ink",
  platinum: "border-ink bg-white text-ink",
  diamond: "border-crimson bg-white text-crimson",
  master: "border-ink bg-crimson text-white",
  grandmaster: "border-crimson bg-ink text-paper",
};

export function PlayerTierBadge({
  tier,
  size = "sm",
}: {
  tier: PlayerTierId;
  size?: "sm" | "md";
}) {
  const info = PLAYER_TIERS.find((t) => t.id === tier) || PLAYER_TIERS[0];
  const pad = size === "md" ? "px-3 py-1 text-xs" : "px-2 py-0.5 text-[10px]";

  return (
    <span
      className={`inline-flex items-center border-2 font-mono font-bold uppercase tracking-wider ${pad} ${TIER_STYLES[tier]}`}
    >
      {info.label}
    </span>
  );
}

export function XpProgressBar({
  totalXp,
  tierInfo,
}: {
  totalXp: number;
  tierInfo?: PlayerTierInfo;
}) {
  const info = tierInfo ?? computePlayerTier(totalXp);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
        <span className="font-bold text-ink">
          {totalXp.toLocaleString("id-ID")} XP
        </span>
        <span className="text-muted">
          {info.nextTierMinXp !== null
            ? `${info.xpToNextTier.toLocaleString("id-ID")} XP menuju tingkat berikutnya`
            : "Tingkat Maksimum Tercapai"}
        </span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={info.progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progres XP pemain"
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

