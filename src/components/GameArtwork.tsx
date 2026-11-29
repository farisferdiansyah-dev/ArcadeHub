interface GameArtworkProps {
  slug: string;
  className?: string;
}

export function GameArtwork({ slug, className = "h-full w-full" }: GameArtworkProps) {
  if (slug === "2048") {
    const tiles: Array<{ x: number; y: number; val: string; fill: string; text: string }> = [
      { x: 108, y: 36, val: "2", fill: "#262522", text: "#F6F5F0" },
      { x: 158, y: 36, val: "4", fill: "#33312E", text: "#F6F5F0" },
      { x: 208, y: 36, val: "8", fill: "#44413B", text: "#F6F5F0" },
      { x: 258, y: 36, val: "16", fill: "#57534C", text: "#F6F5F0" },
      { x: 108, y: 86, val: "4", fill: "#33312E", text: "#F6F5F0" },
      { x: 158, y: 86, val: "32", fill: "#6E6960", text: "#F6F5F0" },
      { x: 208, y: 86, val: "64", fill: "#F6F5F0", text: "#111110" },
      { x: 258, y: 86, val: "128", fill: "#EDEBE4", text: "#111110" },
      { x: 108, y: 136, val: "", fill: "#1B1A18", text: "#F6F5F0" },
      { x: 158, y: 136, val: "16", fill: "#57534C", text: "#F6F5F0" },
      { x: 208, y: 136, val: "256", fill: "#F6F5F0", text: "#111110" },
      { x: 258, y: 136, val: "2048", fill: "#D9381E", text: "#FFFFFF" },
    ];
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#111110" />
        <rect x="98" y="26" width="204" height="168" rx="4" fill="#191816" stroke="#2D2B27" />
        {tiles.map((t, i) => (
          <g key={i}>
            <rect x={t.x} y={t.y} width="42" height="42" rx="2" fill={t.fill} />
            {t.val && (
              <text
                x={t.x + 21}
                y={t.y + 25}
                textAnchor="middle"
                fill={t.text}
                fontSize={t.val.length > 3 ? "11" : "13"}
                fontWeight="700"
                fontFamily="monospace"
              >
                {t.val}
              </text>
            )}
          </g>
        ))}
      </svg>
    );
  }

  if (slug === "canvas-breakout") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#111110" />
        {/* Brick Rows */}
        {[0, 1, 2, 3, 4, 5].map((col) => (
          <rect key={`r1-${col}`} x={44 + col * 53} y={32} width="47" height="14" rx="1" fill="#F6F5F0" />
        ))}
        {[0, 1, 3, 4, 5].map((col) => (
          <rect key={`r2-${col}`} x={44 + col * 53} y={52} width="47" height="14" rx="1" fill="#8C887F" />
        ))}
        {[0, 1, 4, 5].map((col) => (
          <rect key={`r3-${col}`} x={44 + col * 53} y={72} width="47" height="14" rx="1" fill="#D9381E" />
        ))}
        {/* Ball trajectory */}
        <path d="M 218 182 L 178 122 L 210 88" stroke="#44413B" strokeWidth="1.5" strokeDasharray="4 4" />
        {/* Ball */}
        <circle cx="178" cy="122" r="7" fill="#D9381E" />
        {/* Paddle */}
        <rect x="176" y="186" width="84" height="9" rx="2" fill="#F6F5F0" />
      </svg>
    );
  }

  if (slug === "chromium-dino") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#111110" />
        {/* Horizon Ground */}
        <line x1="32" y1="168" x2="368" y2="168" stroke="#57554E" strokeWidth="2" />
        <line x1="64" y1="178" x2="96" y2="178" stroke="#33312E" strokeWidth="2" />
        <line x1="210" y1="180" x2="255" y2="180" stroke="#33312E" strokeWidth="2" />
        {/* Geometric Dino Silhouette (Mid-Jump) */}
        <g fill="#F6F5F0">
          <rect x="116" y="76" width="26" height="20" />
          <rect x="122" y="81" width="4" height="4" fill="#111110" />
          <rect x="108" y="96" width="24" height="26" />
          <rect x="96" y="106" width="12" height="14" />
          <rect x="132" y="104" width="8" height="4" />
          <rect x="110" y="122" width="7" height="12" />
          <rect x="123" y="122" width="7" height="12" />
        </g>
        {/* Jump arc */}
        <path d="M 88 158 Q 120 116 154 152" stroke="#44413B" strokeWidth="1.5" strokeDasharray="3 4" />
        {/* Cactus Obstacle */}
        <g fill="#D9381E">
          <rect x="254" y="124" width="12" height="44" rx="2" />
          <rect x="242" y="136" width="12" height="8" rx="1" />
          <rect x="242" y="128" width="6" height="14" rx="1" />
          <rect x="266" y="140" width="12" height="8" rx="1" />
          <rect x="272" y="132" width="6" height="14" rx="1" />
        </g>
      </svg>
    );
  }

  // Default / retro-snake
  const segments = [
    { x: 112, y: 120 },
    { x: 132, y: 120 },
    { x: 152, y: 120 },
    { x: 172, y: 120 },
    { x: 172, y: 100 },
    { x: 172, y: 80 },
    { x: 192, y: 80 },
    { x: 212, y: 80 },
  ];
  return (
    <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
      <rect width="400" height="220" fill="#111110" />
      {/* Subtle Grid */}
      {[52, 92, 132, 172, 212, 252, 292, 332].map((gx) => (
        <line key={`vx-${gx}`} x1={gx} y1="24" x2={gx} y2="196" stroke="#1E1D1A" strokeWidth="1" />
      ))}
      {[40, 80, 120, 160].map((gy) => (
        <line key={`hy-${gy}`} x1="40" y1={gy} x2="360" y2={gy} stroke="#1E1D1A" strokeWidth="1" />
      ))}
      {/* Snake Body */}
      {segments.map((seg, idx) => (
        <rect
          key={idx}
          x={seg.x}
          y={seg.y}
          width="17"
          height="17"
          rx="1"
          fill={idx === segments.length - 1 ? "#FFFFFF" : "#C9C5BC"}
        />
      ))}
      {/* Food Square */}
      <rect x="272" y="80" width="17" height="17" rx="1" fill="#D9381E" />
    </svg>
  );
}
