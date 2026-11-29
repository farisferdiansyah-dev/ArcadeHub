"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

type DifficultyKey = "mudah" | "sedang" | "sulit";

const DIFFICULTIES: Record<DifficultyKey, { label: string; size: number; mines: number; mult: number }> = {
  mudah: { label: "Mudah (8×8)", size: 8, mines: 10, mult: 1 },
  sedang: { label: "Sedang (10×10)", size: 10, mines: 18, mult: 2 },
  sulit: { label: "Sulit (12×12)", size: 12, mines: 28, mult: 3 },
};

interface Cell {
  mine: boolean;
  revealed: boolean;
  flagged: boolean;
  adjacent: number;
}

function createEmptyGrid(size: number): Cell[][] {
  return Array.from({ length: size }, () =>
    Array.from({ length: size }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }))
  );
}

function placeMines(grid: Cell[][], mines: number, safeR: number, safeC: number): Cell[][] {
  const size = grid.length;
  const next = grid.map((row) => row.map((c) => ({ ...c })));
  let placed = 0;
  while (placed < mines) {
    const r = Math.floor(Math.random() * size);
    const c = Math.floor(Math.random() * size);
    if (next[r][c].mine || (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) continue;
    next[r][c].mine = true;
    placed++;
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (next[r][c].mine) continue;
      let count = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < size && nc >= 0 && nc < size && next[nr][nc].mine) {
            count++;
          }
        }
      }
      next[r][c].adjacent = count;
    }
  }
  return next;
}

function floodReveal(grid: Cell[][], r: number, c: number): void {
  const size = grid.length;
  if (r < 0 || r >= size || c < 0 || c >= size) return;
  const cell = grid[r][c];
  if (cell.revealed || cell.flagged || cell.mine) return;
  cell.revealed = true;
  if (cell.adjacent === 0) {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr !== 0 || dc !== 0) floodReveal(grid, r + dr, c + dc);
      }
    }
  }
}

export default function MinesweeperGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const [difficulty, setDifficulty] = useState<DifficultyKey>("mudah");
  const cfg = DIFFICULTIES[difficulty];
  const [grid, setGrid] = useState<Cell[][]>(() => createEmptyGrid(cfg.size));
  const [started, setStarted] = useState(false);
  const [status, setStatus] = useState<"playing" | "won" | "lost">("playing");
  const [flagMode, setFlagMode] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const startTimeRef = useRef<number>(Date.now());
  const reportedRef = useRef(false);

  const resetBoard = useCallback((diff: DifficultyKey) => {
    setDifficulty(diff);
    setGrid(createEmptyGrid(DIFFICULTIES[diff].size));
    setStarted(false);
    setStatus("playing");
    setSeconds(0);
    reportedRef.current = false;
    onStateChange?.("playing");
  }, [onStateChange]);

  useEffect(() => {
    if (!started || status !== "playing") return;
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [started, status]);

  const reportEnd = useCallback(
    (outcome: "completed" | "game_over", revealedSafe: number) => {
      if (reportedRef.current) return;
      reportedRef.current = true;
      const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
      const score =
        outcome === "completed"
          ? Math.max(100, (500 * cfg.mult) - dur * 2)
          : revealedSafe * 5;
      onSessionEnd({
        score,
        durationSeconds: dur,
        sessionId: createSessionId("minesweeper"),
        outcome,
      });
      onStateChange?.(outcome);
    },
    [cfg.mult, onSessionEnd, onStateChange]
  );

  const toggleFlag = (r: number, c: number) => {
    if (status !== "playing") return;
    setGrid((prev) => {
      if (prev[r][c].revealed) return prev;
      const next = prev.map((row) => row.map((cell) => ({ ...cell })));
      next[r][c].flagged = !next[r][c].flagged;
      return next;
    });
  };

  const handleCellClick = (r: number, c: number) => {
    if (status !== "playing") return;
    if (flagMode) {
      toggleFlag(r, c);
      return;
    }

    if (grid[r][c].flagged || grid[r][c].revealed) return;

    let working = grid.map((row) => row.map((cell) => ({ ...cell })));
    if (!started) {
      working = placeMines(working, cfg.mines, r, c);
      startTimeRef.current = Date.now();
      setStarted(true);
    }

    const target = working[r][c];

    if (target.mine) {
      let safeRevealed = 0;
      for (const row of working) {
        for (const cell of row) {
          if (cell.mine) cell.revealed = true;
          else if (cell.revealed) safeRevealed++;
        }
      }
      setGrid(working);
      setStatus("lost");
      reportEnd("game_over", safeRevealed);
      return;
    }

    floodReveal(working, r, c);
    let safeUnrevealed = 0;
    let safeRevealed = 0;
    for (const row of working) {
      for (const cell of row) {
        if (!cell.mine && !cell.revealed) safeUnrevealed++;
        if (!cell.mine && cell.revealed) safeRevealed++;
      }
    }

    setGrid(working);
    if (safeUnrevealed === 0) {
      setStatus("won");
      reportEnd("completed", safeRevealed);
    }
  };

  const flagsUsed = grid.flat().filter((c) => c.flagged).length;
  const revealedSafeCount = grid.flat().filter((c) => c.revealed && !c.mine).length;
  const totalSafeCells = cfg.size * cfg.size - cfg.mines;

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {(Object.keys(DIFFICULTIES) as DifficultyKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => resetBoard(key)}
            className={`border px-3 py-1 font-mono text-[11px] uppercase ${
              difficulty === key
                ? "border-paper bg-crimson text-white"
                : "border-paper/30 bg-white/5 text-paper/80 hover:border-paper"
            }`}
          >
            {DIFFICULTIES[key].label}
          </button>
        ))}
      </div>

      <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase">
        <span>Ranjau: {cfg.mines - flagsUsed}</span>
        <span>Terbuka: {revealedSafeCount}/{totalSafeCells}</span>
        <span>Waktu: {seconds}d</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setFlagMode((f) => !f)}
            className={`border px-2.5 py-1 text-[11px] ${
              flagMode ? "border-paper bg-crimson text-white" : "border-paper/30 text-paper/80"
            }`}
          >
            {flagMode ? "Mode: Bendera ⚑" : "Mode: Buka"}
          </button>
          <button
            type="button"
            onClick={() => resetBoard(difficulty)}
            className="border border-paper/40 px-2.5 py-1 text-[11px] hover:bg-crimson"
          >
            Ulang
          </button>
        </div>
      </div>

      <div
        className="grid gap-1 border-2 border-paper/30 bg-ink p-2"
        style={{ gridTemplateColumns: `repeat(${cfg.size}, minmax(0, 1fr))` }}
      >
        {grid.map((row, r) =>
          row.map((cell, c) => (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => handleCellClick(r, c)}
              onContextMenu={(e) => {
                e.preventDefault();
                toggleFlag(r, c);
              }}
              aria-label={`Sel ${r + 1},${c + 1}`}
              className={`flex h-7 w-7 items-center justify-center border font-mono text-xs font-bold sm:h-8 sm:w-8 ${
                cell.revealed
                  ? cell.mine
                    ? "border-crimson bg-crimson text-white"
                    : "border-paper/15 bg-paper text-ink"
                  : "border-paper/30 bg-white/15 text-paper hover:bg-white/25"
              }`}
            >
              {cell.revealed
                ? cell.mine
                  ? "✹"
                  : cell.adjacent > 0
                  ? cell.adjacent
                  : ""
                : cell.flagged
                ? "⚑"
                : ""}
            </button>
          ))
        )}
      </div>

      {status !== "playing" && (
        <div role="status" className="text-center font-mono text-xs">
          <p className="font-bold text-paper">
            {status === "won" ? "Selamat! Semua kotak aman terbuka!" : "Ranjau meledak! Game Over."}
          </p>
        </div>
      )}
    </div>
  );
}

