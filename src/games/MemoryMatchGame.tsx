"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

const SYMBOLS = ["★", "◆", "▲", "●", "✚", "❖", "✦", "■", "▼", "◉"];

const LEVELS = {
  mudah: { label: "Mudah (6 Pasang)", pairs: 6, cols: 4 },
  sedang: { label: "Sedang (8 Pasang)", pairs: 8, cols: 4 },
  sulit: { label: "Sulit (10 Pasang)", pairs: 10, cols: 5 },
} as const;

type LevelKey = keyof typeof LEVELS;

interface CardItem {
  id: number;
  symbol: string;
  flipped: boolean;
  matched: boolean;
}

function buildDeck(pairs: number): CardItem[] {
  const chosen = SYMBOLS.slice(0, pairs);
  const doubled = [...chosen, ...chosen];
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled.map((symbol, idx) => ({
    id: idx,
    symbol,
    flipped: false,
    matched: false,
  }));
}

export default function MemoryMatchGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const [level, setLevel] = useState<LevelKey>("mudah");
  const [cards, setCards] = useState<CardItem[]>(() => buildDeck(LEVELS.mudah.pairs));
  const [openIds, setOpenIds] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState(false);
  const [locked, setLocked] = useState(false);
  const startTimeRef = useRef(Date.now());
  const reportedRef = useRef(false);
  const mismatchTimerRef = useRef<number | null>(null);

  const clearMismatchTimer = useCallback(() => {
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
        mismatchTimerRef.current = null;
      }
    };
  }, []);

  const reset = useCallback((nextLevel: LevelKey) => {
    clearMismatchTimer();
    setLevel(nextLevel);
    setCards(buildDeck(LEVELS[nextLevel].pairs));
    setOpenIds([]);
    setMoves(0);
    setSeconds(0);
    setStarted(false);
    setWon(false);
    setLocked(false);
    reportedRef.current = false;
    onStateChange?.("playing");
  }, [clearMismatchTimer, onStateChange]);

  useEffect(() => {
    if (!started || won) return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [started, won]);

  const handleFlip = (id: number) => {
    if (locked || won) return;
    const clicked = cards.find((c) => c.id === id);
    if (!clicked || clicked.flipped || clicked.matched) return;

    if (!started) {
      setStarted(true);
      startTimeRef.current = Date.now();
    }

    const updated = cards.map((c) => (c.id === id ? { ...c, flipped: true } : c));
    const nextOpen = [...openIds, id];
    setCards(updated);
    setOpenIds(nextOpen);

    if (nextOpen.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [firstId, secondId] = nextOpen;
      const first = updated.find((c) => c.id === firstId)!;
      const second = updated.find((c) => c.id === secondId)!;

      if (first.symbol === second.symbol) {
        const matchedDeck = updated.map((c) =>
          c.id === firstId || c.id === secondId ? { ...c, matched: true } : c
        );
        setCards(matchedDeck);
        setOpenIds([]);
        if (matchedDeck.every((c) => c.matched)) {
          setWon(true);
          if (!reportedRef.current) {
            reportedRef.current = true;
            const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
            const score = Math.max(100, LEVELS[level].pairs * 120 - nextMoves * 10 - dur);
            onSessionEnd({
              score,
              durationSeconds: dur,
              sessionId: createSessionId("memory-match"),
              outcome: "completed",
            });
            onStateChange?.("completed");
          }
        }
      } else {
        setLocked(true);
        clearMismatchTimer();
        mismatchTimerRef.current = window.setTimeout(() => {
          mismatchTimerRef.current = null;
          setCards((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId ? { ...c, flipped: false } : c
            )
          );
          setOpenIds([]);
          setLocked(false);
        }, 550);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex flex-wrap justify-center gap-2">
        {(Object.keys(LEVELS) as LevelKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => reset(key)}
            className={`border px-3 py-1 font-mono text-[11px] uppercase ${
              level === key ? "border-paper bg-crimson text-white" : "border-paper/30 text-paper/80"
            }`}
          >
            {LEVELS[key].label}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-sm items-center justify-between font-mono text-xs uppercase">
        <span>Langkah: {moves}</span>
        <span>Waktu: {seconds}d</span>
        <button
          type="button"
          onClick={() => reset(level)}
          className="border border-paper/40 px-2.5 py-1 text-[11px] hover:bg-crimson"
        >
          Ulang
        </button>
      </div>

      <div
        className="grid w-full max-w-sm gap-2"
        style={{ gridTemplateColumns: `repeat(${LEVELS[level].cols}, minmax(0, 1fr))` }}
      >
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => handleFlip(card.id)}
            aria-label={`Kartu ${card.id + 1}`}
            className={`flex aspect-square items-center justify-center border-2 font-display text-2xl font-bold transition-colors ${
              card.matched
                ? "border-crimson bg-crimson text-white"
                : card.flipped
                ? "border-paper bg-paper text-ink"
                : "border-paper/30 bg-white/10 text-paper/40 hover:border-paper"
            }`}
          >
            {card.flipped || card.matched ? card.symbol : "?"}
          </button>
        ))}
      </div>

      {won && (
        <div role="status" className="text-center font-mono text-xs">
          <p className="font-bold text-paper">
            Semua Pasangan Ditemukan dalam {moves} langkah ({seconds}d)!
          </p>
        </div>
      )}
    </div>
  );
}

