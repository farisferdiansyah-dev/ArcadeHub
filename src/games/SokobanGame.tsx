"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

// # = wall, . = goal, $ = box, * = box on goal, @ = player, + = player on goal, ' ' = floor
export const SOKOBAN_LEVELS: string[][] = [
  [
    "#######",
    "#  .  #",
    "#  $  #",
    "#. $@ #",
    "#  $  #",
    "#  .  #",
    "#######",
  ],
  [
    "########",
    "#   #  #",
    "# $  . #",
    "# @##  #",
    "# $  . #",
    "#      #",
    "########",
  ],
  [
    "########",
    "#  ..  #",
    "# $$   #",
    "#  #@# #",
    "#  $ . #",
    "#      #",
    "########",
  ],
];

export interface SokobanSnapshot {
  grid: string[][];
  player: { r: number; c: number };
  moves: number;
}

export function parseSokobanLevel(raw: string[]): SokobanSnapshot {
  const grid = raw.map((line) => line.split(""));
  let player = { r: 1, c: 1 };
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      if (grid[r][c] === "@" || grid[r][c] === "+") {
        player = { r, c };
      }
    }
  }
  return { grid, player, moves: 0 };
}

export function isSokobanLevelSolved(grid: string[][]): boolean {
  for (const row of grid) {
    for (const ch of row) {
      if (ch === "$" || ch === "." || ch === "+") return false;
    }
  }
  return true;
}

export function stepSokoban(curr: SokobanSnapshot, dr: number, dc: number): SokobanSnapshot | null {
  const nr = curr.player.r + dr;
  const nc = curr.player.c + dc;
  const target = curr.grid[nr]?.[nc];
  if (!target || target === "#") return null;

  const nextGrid = curr.grid.map((row) => [...row]);
  const leavePlayer = () => {
    nextGrid[curr.player.r][curr.player.c] =
      nextGrid[curr.player.r][curr.player.c] === "+" ? "." : " ";
  };

  if (target === "$" || target === "*") {
    const br = nr + dr;
    const bc = nc + dc;
    const beyond = nextGrid[br]?.[bc];
    if (beyond !== " " && beyond !== ".") return null;
    nextGrid[br][bc] = beyond === "." ? "*" : "$";
    leavePlayer();
    nextGrid[nr][nc] = target === "*" ? "+" : "@";
  } else {
    leavePlayer();
    nextGrid[nr][nc] = target === "." ? "+" : "@";
  }

  return {
    grid: nextGrid,
    player: { r: nr, c: nc },
    moves: curr.moves + 1,
  };
}

export default function SokobanGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const [levelIdx, setLevelIdx] = useState(0);
  const [snap, setSnap] = useState<SokobanSnapshot>(() => parseSokobanLevel(SOKOBAN_LEVELS[0]));
  const [undoStack, setUndoStack] = useState<SokobanSnapshot[]>([]);
  const [allWon, setAllWon] = useState(false);
  const [transitioning, setTransitioning] = useState(false);
  const totalMovesRef = useRef(0);
  const startTimeRef = useRef(Date.now());
  const reportedRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);

  const clearTransitionTimer = useCallback(() => {
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    setTransitioning(false);
  }, []);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
    };
  }, []);

  const loadLevel = useCallback(
    (idx: number, resetAll = false) => {
      clearTransitionTimer();
      setLevelIdx(idx);
      setSnap(parseSokobanLevel(SOKOBAN_LEVELS[idx]));
      setUndoStack([]);
      if (resetAll) {
        setAllWon(false);
        totalMovesRef.current = 0;
        startTimeRef.current = Date.now();
        reportedRef.current = false;
        onStateChange?.("playing");
      }
    },
    [clearTransitionTimer, onStateChange]
  );

  const tryMove = useCallback(
    (dr: number, dc: number) => {
      if (allWon || transitioning) return;
      const updated = stepSokoban(snap, dr, dc);
      if (!updated) return;

      setUndoStack((prev) => [...prev.slice(-40), snap]);
      setSnap(updated);

      if (isSokobanLevelSolved(updated.grid)) {
        totalMovesRef.current += updated.moves;
        if (levelIdx + 1 < SOKOBAN_LEVELS.length) {
          setTransitioning(true);
          transitionTimerRef.current = window.setTimeout(() => {
            transitionTimerRef.current = null;
            loadLevel(levelIdx + 1, false);
          }, 350);
        } else {
          setAllWon(true);
          if (!reportedRef.current) {
            reportedRef.current = true;
            const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
            const score = Math.max(150, 900 - totalMovesRef.current * 5);
            onSessionEnd({
              score,
              durationSeconds: dur,
              sessionId: createSessionId("sokoban"),
              outcome: "completed",
            });
            onStateChange?.("completed");
          }
        }
      }
    },
    [allWon, transitioning, snap, levelIdx, loadLevel, onSessionEnd, onStateChange]
  );

  const handleUndo = useCallback(() => {
    if (allWon || transitioning || undoStack.length === 0) return;
    const last = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setSnap(last);
  }, [allWon, transitioning, undoStack]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (allWon || transitioning) return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") tryMove(-1, 0);
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") tryMove(1, 0);
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") tryMove(0, -1);
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") tryMove(0, 1);
      else if (e.key === "z" || e.key === "Z") handleUndo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [allWon, transitioning, tryMove, handleUndo]);

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-sm items-center justify-between font-mono text-xs uppercase">
        <span>Level {levelIdx + 1}/{SOKOBAN_LEVELS.length}</span>
        <span>Langkah: {snap.moves}</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0 || allWon || transitioning}
            className="border border-paper/40 px-2.5 py-1 text-[11px] disabled:opacity-40 hover:bg-crimson"
          >
            Undo
          </button>
          <button
            type="button"
            onClick={() => loadLevel(allWon ? 0 : levelIdx, allWon)}
            className="border border-paper/40 px-2.5 py-1 text-[11px] hover:bg-crimson"
          >
            Ulang
          </button>
        </div>
      </div>

      <div
        className="grid gap-1 border-2 border-paper/30 bg-ink p-2"
        style={{ gridTemplateColumns: `repeat(${snap.grid[0].length}, minmax(0, 1fr))` }}
      >
        {snap.grid.map((row, r) =>
          row.map((ch, c) => (
            <div
              key={`${r}-${c}`}
              className={`flex h-9 w-9 items-center justify-center font-mono text-sm font-bold sm:h-10 sm:w-10 ${
                ch === "#"
                  ? "border border-paper/30 bg-[#2C2B28]"
                  : ch === "*"
                  ? "border-2 border-paper bg-crimson text-white"
                  : ch === "$"
                  ? "border-2 border-ink bg-paper text-ink"
                  : ch === "@" || ch === "+"
                  ? "border-2 border-crimson bg-white text-ink"
                  : ch === "."
                  ? "border border-dashed border-crimson bg-ink text-crimson"
                  : "bg-ink"
              }`}
            >
              {ch === "@" || ch === "+" ? "●" : ch === "$" || ch === "*" ? "■" : ch === "." ? "×" : ""}
            </div>
          ))
        )}
      </div>

      {allWon && (
        <div role="status" className="text-center font-mono text-xs">
          <p className="font-bold text-paper">Semua Level Sokoban Selesai!</p>
          <button
            type="button"
            onClick={() => loadLevel(0, true)}
            className="mt-2 border-2 border-paper bg-crimson px-4 py-1.5 font-bold uppercase text-white"
          >
            Main Lagi
          </button>
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <div />
        <button type="button" onClick={() => tryMove(-1, 0)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">▲</button>
        <div />
        <button type="button" onClick={() => tryMove(0, -1)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">◀</button>
        <button type="button" onClick={() => tryMove(1, 0)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">▼</button>
        <button type="button" onClick={() => tryMove(0, 1)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">▶</button>
      </div>
    </div>
  );
}

