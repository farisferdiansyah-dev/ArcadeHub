"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

const COLS = 10;
const ROWS = 18;
const CELL = 22;

const SHAPES: number[][][] = [
  [[1, 1, 1, 1]],
  [[1, 1], [1, 1]],
  [[0, 1, 0], [1, 1, 1]],
  [[1, 0, 0], [1, 1, 1]],
  [[0, 0, 1], [1, 1, 1]],
  [[1, 1, 0], [0, 1, 1]],
  [[0, 1, 1], [1, 1, 0]],
];

const COLORS = ["#F6F3EA", "#C1121F", "#B8B5AE", "#FFFFFF", "#8F1019", "#E4E0D5", "#D64550"];

export function rotateBlockMatrix(m: number[][]): number[][] {
  return m[0].map((_, idx) => m.map((row) => row[idx]).reverse());
}

export function blockCollides(board: number[][], piece: number[][], px: number, py: number): boolean {
  for (let r = 0; r < piece.length; r++) {
    for (let c = 0; c < piece[r].length; c++) {
      if (!piece[r][c]) continue;
      const nr = py + r;
      const nc = px + c;
      if (nc < 0 || nc >= COLS || nr >= ROWS) return true;
      if (nr >= 0 && board[nr][nc] !== 0) return true;
    }
  }
  return false;
}

export function tryRotateWithWallKicks(
  board: number[][],
  piece: number[][],
  px: number,
  py: number
): { piece: number[][]; px: number } | null {
  const rotated = rotateBlockMatrix(piece);
  const kicks = [0, -1, 1, -2, 2, -3, 3];
  for (const dx of kicks) {
    if (!blockCollides(board, rotated, px + dx, py)) {
      return { piece: rotated, px: px + dx };
    }
  }
  return null;
}

export default function BlockPuzzleGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "game_over">("playing");
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);

  const stateRef = useRef({
    board: Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0)),
    piece: SHAPES[0],
    colorIdx: 1,
    px: 3,
    py: 0,
    score: 0,
    lines: 0,
    startTime: Date.now(),
    sessionReported: false,
  });

  const collides = blockCollides;

  const finishSession = useCallback(() => {
    const s = stateRef.current;
    if (s.sessionReported) return;
    s.sessionReported = true;
    const durationSeconds = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
    onSessionEnd({
      score: s.score,
      durationSeconds,
      sessionId: createSessionId("block-puzzle"),
      outcome: "game_over",
    });
    onStateChange?.("game_over");
  }, [onSessionEnd, onStateChange]);

  const spawnPiece = useCallback(() => {
    const s = stateRef.current;
    const idx = Math.floor(Math.random() * SHAPES.length);
    s.piece = SHAPES[idx];
    s.colorIdx = idx + 1;
    s.px = Math.floor((COLS - s.piece[0].length) / 2);
    s.py = 0;
    if (collides(s.board, s.piece, s.px, s.py)) {
      setPhase("game_over");
      finishSession();
    }
  }, [finishSession]);

  const lockPiece = useCallback(() => {
    const s = stateRef.current;
    for (let r = 0; r < s.piece.length; r++) {
      for (let c = 0; c < s.piece[r].length; c++) {
        if (s.piece[r][c] && s.py + r >= 0) {
          s.board[s.py + r][s.px + c] = s.colorIdx;
        }
      }
    }
    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (s.board[r].every((v) => v !== 0)) {
        s.board.splice(r, 1);
        s.board.unshift(Array<number>(COLS).fill(0));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      s.lines += cleared;
      s.score += cleared * cleared * 100;
      setLines(s.lines);
      setScore(s.score);
    }
    spawnPiece();
  }, [spawnPiece]);

  const move = useCallback(
    (dx: number, dy: number) => {
      const s = stateRef.current;
      if (!collides(s.board, s.piece, s.px + dx, s.py + dy)) {
        s.px += dx;
        s.py += dy;
        return true;
      }
      if (dy > 0) lockPiece();
      return false;
    },
    [lockPiece]
  );

  const rotate = useCallback(() => {
    const s = stateRef.current;
    const res = tryRotateWithWallKicks(s.board, s.piece, s.px, s.py);
    if (res) {
      s.piece = res.piece;
      s.px = res.px;
    }
  }, []);

  const hardDrop = useCallback(() => {
    const s = stateRef.current;
    let dropped = 0;
    while (!collides(s.board, s.piece, s.px, s.py + 1)) {
      s.py += 1;
      dropped += 1;
    }
    if (dropped > 0) {
      s.score += dropped * 2;
      setScore(s.score);
    }
    lockPiece();
  }, [collides, lockPiece]);

  const startGame = useCallback(() => {
    const s = stateRef.current;
    s.board = Array.from({ length: ROWS }, () => Array<number>(COLS).fill(0));
    s.score = 0;
    s.lines = 0;
    s.startTime = Date.now();
    s.sessionReported = false;
    setScore(0);
    setLines(0);
    spawnPiece();
    setPhase("playing");
    onStateChange?.("playing");
  }, [spawnPiece, onStateChange]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const s = stateRef.current;

    ctx.fillStyle = "#171717";
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);

    ctx.strokeStyle = "rgba(246,243,234,0.08)";
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        const val = s.board[r][c];
        if (val !== 0) {
          ctx.fillStyle = COLORS[(val - 1) % COLORS.length];
          ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    }

    ctx.fillStyle = COLORS[(s.colorIdx - 1) % COLORS.length];
    for (let r = 0; r < s.piece.length; r++) {
      for (let c = 0; c < s.piece[r].length; c++) {
        if (s.piece[r][c]) {
          ctx.fillRect((s.px + c) * CELL + 1, (s.py + r) * CELL + 1, CELL - 2, CELL - 2);
        }
      }
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === "p") {
        setPhase((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
        return;
      }
      if (phase !== "playing") return;
      if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", " "].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowLeft" || k === "a") move(-1, 0);
      else if (e.key === "ArrowRight" || k === "d") move(1, 0);
      else if (e.key === "ArrowDown" || k === "s") move(0, 1);
      else if (e.key === "ArrowUp" || k === "w") rotate();
      else if (e.key === " ") hardDrop();
      draw();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, move, rotate, hardDrop, draw]);

  useEffect(() => {
    draw();
    if (phase !== "playing") return;
    const speedMs = Math.max(140, 520 - Math.floor(lines / 3) * 45);
    const id = window.setInterval(() => {
      move(0, 1);
      draw();
    }, speedMs);
    return () => window.clearInterval(id);
  }, [phase, lines, move, draw]);

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-[260px] items-center justify-between font-mono text-xs uppercase">
        <span>Skor: <strong className="text-crimson">{score}</strong></span>
        <span>Baris: {lines}</span>
        {(phase === "playing" || phase === "paused") && (
          <button
            type="button"
            onClick={() => setPhase((p) => (p === "playing" ? "paused" : "playing"))}
            className="border border-paper/40 px-2 py-0.5 text-[11px] hover:bg-crimson"
          >
            {phase === "playing" ? "Jeda" : "Lanjut"}
          </button>
        )}
      </div>

      <div className="relative">
        <canvas
          ref={canvasRef}
          width={COLS * CELL}
          height={ROWS * CELL}
          className="border-2 border-paper/30 bg-ink"
        />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/85 p-4 text-center">
            <p className="font-display text-2xl font-bold text-paper">
              {phase === "ready" && "Block Puzzle"}
              {phase === "paused" && "Dijeda"}
              {phase === "game_over" && "Game Over"}
            </p>
            <p className="mt-1 font-mono text-xs text-paper/80">
              {phase === "ready" ? "Putar & susun balok untuk menghapus baris." : `Skor Akhir: ${score}`}
            </p>
            <button
              type="button"
              onClick={phase === "paused" ? () => setPhase("playing") : startGame}
              className="mt-4 border-2 border-paper bg-crimson px-5 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-crimson-dark"
            >
              {phase === "paused" ? "Lanjut" : phase === "ready" ? "Mulai Bermain" : "Main Lagi"}
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-2 sm:hidden">
        <button type="button" disabled={phase !== "playing"} onClick={() => { if (phase !== "playing") return; move(-1, 0); draw(); }} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-xs disabled:opacity-40">◀</button>
        <button type="button" disabled={phase !== "playing"} onClick={() => { if (phase !== "playing") return; rotate(); draw(); }} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-xs disabled:opacity-40">Putar</button>
        <button type="button" disabled={phase !== "playing"} onClick={() => { if (phase !== "playing") return; move(1, 0); draw(); }} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-xs disabled:opacity-40">▶</button>
        <button type="button" disabled={phase !== "playing"} onClick={() => { if (phase !== "playing") return; hardDrop(); draw(); }} className="border-2 border-paper bg-crimson px-3 py-2 font-mono text-xs font-bold text-white disabled:opacity-40">Jatuh</button>
      </div>
    </div>
  );
}

