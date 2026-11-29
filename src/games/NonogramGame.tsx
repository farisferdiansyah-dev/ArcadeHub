"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

interface NonogramPuzzle {
  id: string;
  label: string;
  title: string;
  solution: number[][];
}

const PUZZLES: NonogramPuzzle[] = [
  {
    id: "mudah",
    label: "Mudah (5×5)",
    title: "Hati Piksel",
    solution: [
      [0, 1, 0, 1, 0],
      [1, 1, 1, 1, 1],
      [1, 1, 1, 1, 1],
      [0, 1, 1, 1, 0],
      [0, 0, 1, 0, 0],
    ],
  },
  {
    id: "sedang",
    label: "Sedang (6×6)",
    title: "Mahkota",
    solution: [
      [1, 0, 0, 0, 0, 1],
      [1, 1, 0, 0, 1, 1],
      [1, 1, 1, 1, 1, 1],
      [1, 0, 1, 1, 0, 1],
      [1, 1, 1, 1, 1, 1],
      [0, 1, 1, 1, 1, 0],
    ],
  },
  {
    id: "sulit",
    label: "Sulit (7×7)",
    title: "Roket",
    solution: [
      [0, 0, 0, 1, 0, 0, 0],
      [0, 0, 1, 1, 1, 0, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [0, 1, 0, 1, 0, 1, 0],
      [0, 1, 1, 1, 1, 1, 0],
      [1, 1, 0, 1, 0, 1, 1],
      [1, 0, 0, 1, 0, 0, 1],
    ],
  },
];

export function computeLineClues(line: number[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run++;
    else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

function cluesEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

export function isNonogramSolvedByClues(
  board: number[][],
  rowClues: number[][],
  colClues: number[][]
): boolean {
  const size = board.length;
  for (let r = 0; r < size; r++) {
    const line = board[r].map((v) => (v === 1 ? 1 : 0));
    if (!cluesEqual(computeLineClues(line), rowClues[r])) return false;
  }
  for (let c = 0; c < size; c++) {
    const line = board.map((row) => (row[c] === 1 ? 1 : 0));
    if (!cluesEqual(computeLineClues(line), colClues[c])) return false;
  }
  return true;
}

// 0 = empty, 1 = filled, 2 = crossed (X)
export default function NonogramGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const [puzzleIdx, setPuzzleIdx] = useState(0);
  const puzzle = PUZZLES[puzzleIdx];
  const size = puzzle.solution.length;

  const [board, setBoard] = useState<number[][]>(() =>
    Array.from({ length: size }, () => Array<number>(size).fill(0))
  );
  const [markMode, setMarkMode] = useState<"fill" | "cross">("fill");
  const [won, setWon] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const startTimeRef = useRef(Date.now());
  const reportedRef = useRef(false);

  const rowClues = useMemo(
    () => puzzle.solution.map((row) => computeLineClues(row)),
    [puzzle]
  );
  const colClues = useMemo(
    () =>
      Array.from({ length: size }, (_, c) =>
        computeLineClues(puzzle.solution.map((row) => row[c]))
      ),
    [puzzle, size]
  );

  const selectPuzzle = useCallback((idx: number) => {
    const n = PUZZLES[idx].solution.length;
    setPuzzleIdx(idx);
    setBoard(Array.from({ length: n }, () => Array<number>(n).fill(0)));
    setWon(false);
    setMistakes(0);
    startTimeRef.current = Date.now();
    reportedRef.current = false;
    onStateChange?.("playing");
  }, [onStateChange]);

  const toggleCell = (r: number, c: number, forceCross = false) => {
    if (won) return;
    const mode = forceCross ? "cross" : markMode;
    const next = board.map((row) => [...row]);
    let nextMistakes = mistakes;

    if (mode === "fill") {
      next[r][c] = next[r][c] === 1 ? 0 : 1;
      if (next[r][c] === 1 && puzzle.solution[r][c] === 0) {
        nextMistakes = mistakes + 1;
        setMistakes(nextMistakes);
      }
    } else {
      next[r][c] = next[r][c] === 2 ? 0 : 2;
    }

    setBoard(next);

    if (isNonogramSolvedByClues(next, rowClues, colClues)) {
      setWon(true);
      if (!reportedRef.current) {
        reportedRef.current = true;
        const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const score = Math.max(100, (puzzleIdx + 1) * 300 - nextMistakes * 15);
        onSessionEnd({
          score,
          durationSeconds: dur,
          sessionId: createSessionId("nonogram"),
          outcome: "completed",
        });
        onStateChange?.("completed");
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex flex-wrap justify-center gap-2">
        {PUZZLES.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPuzzle(idx)}
            className={`border px-3 py-1 font-mono text-[11px] uppercase ${
              idx === puzzleIdx
                ? "border-paper bg-crimson text-white"
                : "border-paper/30 bg-white/5 text-paper/80"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 font-mono text-xs uppercase">
        <button
          type="button"
          onClick={() => setMarkMode((m) => (m === "fill" ? "cross" : "fill"))}
          className={`border px-3 py-1 text-[11px] ${
            markMode === "cross" ? "border-paper bg-crimson text-white" : "border-paper/40 bg-white/10"
          }`}
        >
          {markMode === "fill" ? "Mode: Isi ■" : "Mode: Silang ×"}
        </button>
        <button
          type="button"
          onClick={() => selectPuzzle(puzzleIdx)}
          className="border border-paper/40 px-3 py-1 text-[11px] hover:bg-crimson"
        >
          Ulang
        </button>
      </div>

      <div className="overflow-x-auto">
        <div
          className="grid gap-1"
          style={{ gridTemplateColumns: `auto repeat(${size}, minmax(0, 1fr))` }}
        >
          <div />
          {colClues.map((clues, c) => (
            <div
              key={`col-${c}`}
              className="flex flex-col items-center justify-end pb-1 font-mono text-[11px] leading-tight text-paper/80"
            >
              {clues.map((n, i) => (
                <span key={i}>{n}</span>
              ))}
            </div>
          ))}

          {board.map((row, r) => (
            <div key={`row-wrap-${r}`} className="contents">
              <div className="flex items-center justify-end gap-1.5 pr-2 font-mono text-[11px] text-paper/80">
                {rowClues[r].map((n, i) => (
                  <span key={i}>{n}</span>
                ))}
              </div>
              {row.map((val, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => toggleCell(r, c, false)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    toggleCell(r, c, true);
                  }}
                  aria-label={`Sel Nonogram ${r + 1},${c + 1}`}
                  className={`flex h-8 w-8 items-center justify-center border font-mono text-xs font-bold sm:h-9 sm:w-9 ${
                    val === 1
                      ? "border-paper bg-paper text-ink"
                      : "border-paper/30 bg-white/10 text-crimson hover:bg-white/20"
                  }`}
                >
                  {val === 2 ? "×" : ""}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {won && (
        <div role="status" className="text-center font-mono text-xs">
          <p className="font-bold text-paper">Teka-teki Terpecahkan: {puzzle.title}!</p>
        </div>
      )}
    </div>
  );
}

