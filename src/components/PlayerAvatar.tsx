export const AVATAR_PRESETS = [
  { id: "preset:grid", label: "Kisi" },
  { id: "preset:diamond", label: "Berlian" },
  { id: "preset:orbit", label: "Orbit" },
  { id: "preset:chevron", label: "Panah" },
  { id: "preset:blocks", label: "Balok" },
  { id: "preset:horizon", label: "Cakrawala" },
] as const;

export type AvatarPresetId = (typeof AVATAR_PRESETS)[number]["id"];

export function PlayerAvatar({
  avatarUrl,
  size = 56,
}: {
  avatarUrl?: string | null;
  size?: number;
}) {
  const preset = avatarUrl || "preset:grid";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0 border border-ink bg-ink"
    >
      <rect width="64" height="64" fill="#111110" />
      {preset === "preset:diamond" && (
        <>
          <polygon points="32,10 54,32 32,54 10,32" stroke="#F6F5F0" strokeWidth="2.5" />
          <polygon points="32,22 42,32 32,42 22,32" fill="#D9381E" />
        </>
      )}
      {preset === "preset:orbit" && (
        <>
          <circle cx="32" cy="32" r="20" stroke="#57554E" strokeWidth="2" />
          <circle cx="32" cy="32" r="9" fill="#F6F5F0" />
          <circle cx="48" cy="18" r="5" fill="#D9381E" />
        </>
      )}
      {preset === "preset:chevron" && (
        <>
          <polyline points="16,42 32,26 48,42" stroke="#F6F5F0" strokeWidth="4" strokeLinecap="square" />
          <polyline points="16,28 32,12 48,28" stroke="#D9381E" strokeWidth="4" strokeLinecap="square" />
        </>
      )}
      {preset === "preset:blocks" && (
        <>
          <rect x="12" y="14" width="18" height="16" fill="#F6F5F0" />
          <rect x="34" y="14" width="18" height="16" fill="#57554E" />
          <rect x="12" y="34" width="18" height="16" fill="#D9381E" />
          <rect x="34" y="34" width="18" height="16" fill="#F6F5F0" />
        </>
      )}
      {preset === "preset:horizon" && (
        <>
          <line x1="8" y1="42" x2="56" y2="42" stroke="#F6F5F0" strokeWidth="2.5" />
          <circle cx="32" cy="30" r="12" fill="#D9381E" />
          <rect x="8" y="42" width="48" height="14" fill="#111110" />
          <line x1="16" y1="49" x2="48" y2="49" stroke="#57554E" strokeWidth="2" />
        </>
      )}
      {(!preset || preset === "preset:grid" || !AVATAR_PRESETS.some((p) => p.id === preset)) && (
        <>
          <rect x="12" y="12" width="12" height="12" fill="#F6F5F0" />
          <rect x="26" y="12" width="12" height="12" fill="#33312E" />
          <rect x="40" y="12" width="12" height="12" fill="#F6F5F0" />
          <rect x="12" y="26" width="12" height="12" fill="#33312E" />
          <rect x="26" y="26" width="12" height="12" fill="#D9381E" />
          <rect x="40" y="26" width="12" height="12" fill="#33312E" />
          <rect x="12" y="40" width="12" height="12" fill="#F6F5F0" />
          <rect x="26" y="40" width="12" height="12" fill="#33312E" />
          <rect x="40" y="40" width="12" height="12" fill="#F6F5F0" />
        </>
      )}
    </svg>
  );
}
