interface GameArtworkProps {
  slug: string;
  className?: string;
}

export function GameArtwork({ slug, className = "h-full w-full" }: GameArtworkProps) {
  if (slug === "2048") {
    const tiles: Array<{ x: number; y: number; val: string; fill: string; text: string }> = [
      { x: 108, y: 36, val: "2", fill: "#262522", text: "#F6F3EA" },
      { x: 158, y: 36, val: "4", fill: "#33312E", text: "#F6F3EA" },
      { x: 208, y: 36, val: "8", fill: "#44413B", text: "#F6F3EA" },
      { x: 258, y: 36, val: "16", fill: "#57534C", text: "#F6F3EA" },
      { x: 108, y: 86, val: "4", fill: "#33312E", text: "#F6F3EA" },
      { x: 158, y: 86, val: "32", fill: "#6E6960", text: "#F6F3EA" },
      { x: 208, y: 86, val: "64", fill: "#F6F3EA", text: "#171717" },
      { x: 258, y: 86, val: "128", fill: "#EDEBE4", text: "#171717" },
      { x: 108, y: 136, val: "", fill: "#1B1A18", text: "#F6F3EA" },
      { x: 158, y: 136, val: "16", fill: "#57534C", text: "#F6F3EA" },
      { x: 208, y: 136, val: "256", fill: "#F6F3EA", text: "#171717" },
      { x: 258, y: 136, val: "2048", fill: "#C1121F", text: "#FFFFFF" },
    ];
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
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
        <rect width="400" height="220" fill="#171717" />
        {[0, 1, 2, 3, 4, 5].map((col) => (
          <rect key={`r1-${col}`} x={44 + col * 53} y={32} width="47" height="14" rx="1" fill="#F6F3EA" />
        ))}
        {[0, 1, 3, 4, 5].map((col) => (
          <rect key={`r2-${col}`} x={44 + col * 53} y={52} width="47" height="14" rx="1" fill="#8C887F" />
        ))}
        {[0, 1, 4, 5].map((col) => (
          <rect key={`r3-${col}`} x={44 + col * 53} y={72} width="47" height="14" rx="1" fill="#C1121F" />
        ))}
        <path d="M 218 182 L 178 122 L 210 88" stroke="#44413B" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="178" cy="122" r="7" fill="#C1121F" />
        <rect x="176" y="186" width="84" height="9" rx="2" fill="#F6F3EA" />
      </svg>
    );
  }

  if (slug === "chromium-dino") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <line x1="32" y1="168" x2="368" y2="168" stroke="#57554E" strokeWidth="2" />
        <line x1="64" y1="178" x2="96" y2="178" stroke="#33312E" strokeWidth="2" />
        <line x1="210" y1="180" x2="255" y2="180" stroke="#33312E" strokeWidth="2" />
        <g fill="#F6F3EA">
          <rect x="116" y="76" width="26" height="20" />
          <rect x="122" y="81" width="4" height="4" fill="#171717" />
          <rect x="108" y="96" width="24" height="26" />
          <rect x="96" y="106" width="12" height="14" />
          <rect x="132" y="104" width="8" height="4" />
          <rect x="110" y="122" width="7" height="12" />
          <rect x="123" y="122" width="7" height="12" />
        </g>
        <path d="M 88 158 Q 120 116 154 152" stroke="#44413B" strokeWidth="1.5" strokeDasharray="3 4" />
        <g fill="#C1121F">
          <rect x="254" y="124" width="12" height="44" rx="2" />
          <rect x="242" y="136" width="12" height="8" rx="1" />
          <rect x="242" y="128" width="6" height="14" rx="1" />
          <rect x="266" y="140" width="12" height="8" rx="1" />
          <rect x="272" y="132" width="6" height="14" rx="1" />
        </g>
      </svg>
    );
  }

  if (slug === "maze-chaser") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <rect x="52" y="28" width="296" height="164" stroke="#F6F3EA" strokeWidth="3" />
        <path d="M112 28 V120 M112 120 H210 M288 192 V96 M210 72 H348 M52 146 H165" stroke="#F6F3EA" strokeWidth="3" />
        {[82, 146, 180, 240, 270, 315].map((cx) => (
          <circle key={cx} cx={cx} cy="56" r="4" fill="#F6F3EA" />
        ))}
        <circle cx="84" cy="100" r="13" fill="#F6F3EA" stroke="#C1121F" strokeWidth="3" />
        <rect x="248" y="124" width="24" height="24" fill="#C1121F" />
        <rect x="254" y="130" width="4" height="4" fill="#F6F3EA" />
        <rect x="264" y="130" width="4" height="4" fill="#F6F3EA" />
      </svg>
    );
  }

  if (slug === "space-defender") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        {[80, 140, 200, 260, 320].map((x) => (
          <rect key={x} x={x - 16} y="36" width="32" height="18" fill="#F6F3EA" />
        ))}
        <rect x="148" y="72" width="104" height="26" fill="#C1121F" />
        <rect x="198" y="114" width="4" height="22" fill="#FFFFFF" />
        <polygon points="200,152 178,190 222,190" fill="#F6F3EA" />
        <rect x="196" y="168" width="8" height="14" fill="#C1121F" />
      </svg>
    );
  }

  if (slug === "minesweeper") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        {[0, 1, 2, 3, 4].map((c) =>
          [0, 1, 2].map((r) => {
            const x = 95 + c * 44;
            const y = 44 + r * 44;
            const revealed = (r === 0 && c < 3) || (r === 1 && c === 1);
            const flagged = r === 1 && c === 3;
            return (
              <g key={`${r}-${c}`}>
                <rect x={x} y={y} width="38" height="38" fill={revealed ? "#F6F3EA" : flagged ? "#C1121F" : "#2D2B27"} stroke="#57554E" />
                {r === 0 && c === 2 && (
                  <text x={x + 19} y={y + 25} textAnchor="middle" fill="#171717" fontSize="18" fontWeight="700" fontFamily="monospace">2</text>
                )}
                {r === 1 && c === 1 && (
                  <text x={x + 19} y={y + 25} textAnchor="middle" fill="#C1121F" fontSize="18" fontWeight="700" fontFamily="monospace">1</text>
                )}
                {flagged && (
                  <text x={x + 19} y={y + 25} textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="700">⚑</text>
                )}
              </g>
            );
          })
        )}
      </svg>
    );
  }

  if (slug === "block-puzzle") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <rect x="130" y="20" width="140" height="180" stroke="#57554E" strokeWidth="2" />
        {/* Falling T-piece */}
        <rect x="184" y="42" width="24" height="24" fill="#C1121F" />
        <rect x="160" y="66" width="24" height="24" fill="#C1121F" />
        <rect x="184" y="66" width="24" height="24" fill="#C1121F" />
        <rect x="208" y="66" width="24" height="24" fill="#C1121F" />
        {/* Bottom stack */}
        {[136, 160, 184, 208, 232].map((x) => (
          <rect key={x} x={x} y="168" width="24" height="24" fill="#F6F3EA" stroke="#171717" />
        ))}
        {[136, 160, 232].map((x) => (
          <rect key={`s2-${x}`} x={x} y="144" width="24" height="24" fill="#B8B5AE" stroke="#171717" />
        ))}
      </svg>
    );
  }

  if (slug === "sky-hopper") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <rect x="86" y="168" width="84" height="10" fill="#F6F3EA" />
        <rect x="196" y="128" width="84" height="10" fill="#C1121F" />
        <rect x="120" y="84" width="84" height="10" fill="#F6F3EA" />
        <path d="M128 164 Q165 110 232 122" stroke="#57554E" strokeWidth="2" strokeDasharray="4 4" />
        <rect x="148" y="54" width="24" height="24" fill="#FFFFFF" />
        <rect x="148" y="60" width="24" height="6" fill="#C1121F" />
      </svg>
    );
  }

  if (slug === "chess") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => (
            <rect
              key={`${r}-${c}`}
              x={116 + c * 42}
              y={26 + r * 42}
              width="42"
              height="42"
              fill={(r + c) % 2 === 0 ? "#F6F3EA" : "#B8B5AE"}
            />
          ))
        )}
        <rect x="200" y="68" width="42" height="42" fill="#C1121F" />
        <text x="179" y="140" textAnchor="middle" fill="#171717" fontSize="30">♘</text>
        <text x="221" y="99" textAnchor="middle" fill="#FFFFFF" fontSize="30">♛</text>
        <text x="263" y="182" textAnchor="middle" fill="#171717" fontSize="30">♔</text>
      </svg>
    );
  }

  if (slug === "sokoban") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <rect x="84" y="34" width="232" height="152" stroke="#57554E" strokeWidth="4" />
        <rect x="116" y="88" width="38" height="38" fill="#FFFFFF" stroke="#C1121F" strokeWidth="3" />
        <circle cx="135" cy="107" r="8" fill="#171717" />
        <rect x="176" y="88" width="38" height="38" fill="#F6F3EA" />
        <rect x="242" y="88" width="38" height="38" fill="#C1121F" stroke="#F6F3EA" strokeWidth="2" />
      </svg>
    );
  }

  if (slug === "nonogram") {
    const pattern = [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ];
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        {pattern.map((row, r) =>
          row.map((v, c) => (
            <rect
              key={`${r}-${c}`}
              x={125 + c * 30}
              y={35 + r * 30}
              width="27"
              height="27"
              fill={v ? (r === 2 && c === 2 ? "#C1121F" : "#F6F3EA") : "#282724"}
            />
          ))
        )}
      </svg>
    );
  }

  if (slug === "pong-duel") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <line x1="200" y1="20" x2="200" y2="200" stroke="#57554E" strokeWidth="2" strokeDasharray="6 6" />
        <rect x="44" y="64" width="12" height="72" fill="#F6F3EA" />
        <rect x="344" y="84" width="12" height="72" fill="#F6F3EA" />
        <circle cx="230" cy="108" r="10" fill="#C1121F" />
      </svg>
    );
  }

  if (slug === "memory-match") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        {[0, 1, 2, 3].map((i) => (
          <g key={i}>
            <rect
              x={68 + i * 68}
              y="62"
              width="56"
              height="96"
              fill={i === 1 || i === 2 ? "#C1121F" : "#F6F3EA"}
              stroke="#171717"
              strokeWidth="2"
            />
            <text
              x={96 + i * 68}
              y="120"
              textAnchor="middle"
              fill={i === 1 || i === 2 ? "#FFFFFF" : "#171717"}
              fontSize="26"
              fontWeight="700"
            >
              {i === 1 || i === 2 ? "★" : "?"}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  if (slug === "type-rush") {
    return (
      <svg viewBox="0 0 400 220" fill="none" className={className} aria-hidden="true">
        <rect width="400" height="220" fill="#171717" />
        <rect x="64" y="54" width="272" height="54" stroke="#F6F3EA" strokeWidth="2" />
        <text x="200" y="90" textAnchor="middle" fill="#F6F3EA" fontSize="24" fontWeight="700" fontFamily="monospace">
          TYPE RUSH_
        </text>
        {["A", "S", "D", "F", "J", "K"].map((k, idx) => (
          <g key={k}>
            <rect x={76 + idx * 42} y="132" width="34" height="34" fill={idx === 2 ? "#C1121F" : "#2D2B27"} stroke="#F6F3EA" />
            <text x={93 + idx * 42} y="155" textAnchor="middle" fill="#F6F3EA" fontSize="14" fontWeight="700" fontFamily="monospace">
              {k}
            </text>
          </g>
        ))}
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
      <rect width="400" height="220" fill="#171717" />
      {[52, 92, 132, 172, 212, 252, 292, 332].map((gx) => (
        <line key={`vx-${gx}`} x1={gx} y1="24" x2={gx} y2="196" stroke="#1E1D1A" strokeWidth="1" />
      ))}
      {[40, 80, 120, 160].map((gy) => (
        <line key={`hy-${gy}`} x1="40" y1={gy} x2="360" y2={gy} stroke="#1E1D1A" strokeWidth="1" />
      ))}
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
      <rect x="272" y="80" width="17" height="17" rx="1" fill="#C1121F" />
    </svg>
  );
}
