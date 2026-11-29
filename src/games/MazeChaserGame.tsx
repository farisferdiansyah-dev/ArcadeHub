"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

// 1 = wall, 0 = pellet, 2 = empty/spawn, 3 = power gem
export const MAZE_LEVELS: number[][][] = [
  [
    [1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,0,0,0,1,0,0,0,0,0,3,1],
    [1,0,1,1,0,1,0,1,1,1,1,0,1],
    [1,0,1,0,0,0,0,0,0,0,1,0,1],
    [1,0,1,0,1,1,2,1,1,0,1,0,1],
    [1,0,0,0,1,2,2,2,1,0,0,0,1],
    [1,0,1,0,1,1,1,1,1,0,1,0,1],
    [1,0,1,0,0,0,0,0,0,0,1,0,1],
    [1,3,0,0,1,0,1,0,1,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1],
  ],
  [
    [1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,2,0,0,1,0,0,0,1,0,0,3,1],
    [1,0,1,0,1,0,1,0,1,0,1,0,1],
    [1,0,1,0,0,0,1,0,0,0,1,0,1],
    [1,0,0,0,1,2,2,2,1,0,0,0,1],
    [1,1,1,0,1,2,2,2,1,0,1,1,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,1,1,0,1],
    [1,3,0,0,0,0,1,0,0,0,0,3,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1],
  ],
];

export interface MazeEnemySpawn {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

export const MAZE_ENEMY_SPAWNS: MazeEnemySpawn[][] = [
  [
    { x: 6, y: 5, dx: 1, dy: 0 },
    { x: 11, y: 8, dx: -1, dy: 0 },
  ],
  [
    { x: 6, y: 5, dx: 1, dy: 0 },
    { x: 10, y: 8, dx: -1, dy: 0 },
  ],
];

interface Vec {
  x: number;
  y: number;
}

export function isHeadOnSwap(
  prevPlayer: Vec,
  currPlayer: Vec,
  prevEnemy: Vec,
  currEnemy: Vec
): boolean {
  return (
    prevPlayer.x === currEnemy.x &&
    prevPlayer.y === currEnemy.y &&
    prevEnemy.x === currPlayer.x &&
    prevEnemy.y === currPlayer.y
  );
}

const TILE = 32;
const COLS = 13;
const ROWS = 10;

export default function MazeChaserGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "won" | "game_over">("playing");
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);

  const stateRef = useRef({
    grid: MAZE_LEVELS[0].map((r) => [...r]),
    player: { x: 1, y: 1 },
    dir: { x: 0, y: 0 },
    nextDir: { x: 0, y: 0 },
    enemies: MAZE_ENEMY_SPAWNS[0].map((e) => ({ ...e })),
    score: 0,
    levelIdx: 0,
    lives: 3,
    powerTicks: 0,
    startTime: Date.now(),
    sessionReported: false,
  });

  const loadLevel = useCallback((idx: number, resetScore: boolean) => {
    const s = stateRef.current;
    s.levelIdx = idx;
    s.grid = MAZE_LEVELS[idx].map((r) => [...r]);
    s.player = { x: 1, y: 1 };
    s.dir = { x: 0, y: 0 };
    s.nextDir = { x: 0, y: 0 };
    s.enemies = MAZE_ENEMY_SPAWNS[idx].map((e) => ({ ...e }));
    s.powerTicks = 0;
    if (resetScore) {
      s.score = 0;
      s.lives = 3;
      s.startTime = Date.now();
      s.sessionReported = false;
      setScore(0);
      setLives(3);
    }
    setLevel(idx + 1);
  }, []);

  const finishSession = useCallback(
    (outcome: "completed" | "game_over") => {
      const s = stateRef.current;
      if (s.sessionReported) return;
      s.sessionReported = true;
      const durationSeconds = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
      onSessionEnd({
        score: s.score,
        durationSeconds,
        sessionId: createSessionId("maze-chaser"),
        outcome,
      });
      onStateChange?.(outcome);
    },
    [onSessionEnd, onStateChange]
  );

  const startGame = useCallback(() => {
    loadLevel(0, true);
    setPhase("playing");
    onStateChange?.("playing");
  }, [loadLevel, onStateChange]);

  const setDirection = useCallback((dx: number, dy: number) => {
    stateRef.current.nextDir = { x: dx, y: dy };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "p" || e.key === "P") {
        setPhase((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
        return;
      }
      if (phase !== "playing") return;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") setDirection(0, -1);
      else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") setDirection(0, 1);
      else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") setDirection(-1, 0);
      else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") setDirection(1, 0);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, setDirection]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#171717";
      ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = s.grid[r][c];
          const px = c * TILE;
          const py = r * TILE;
          if (cell === 1) {
            ctx.fillStyle = "#2A2926";
            ctx.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
            ctx.strokeStyle = "#F6F3EA";
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
          } else if (cell === 0) {
            ctx.fillStyle = "#F6F3EA";
            ctx.beginPath();
            ctx.arc(px + TILE / 2, py + TILE / 2, 3.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (cell === 3) {
            ctx.fillStyle = "#C1121F";
            ctx.beginPath();
            ctx.arc(px + TILE / 2, py + TILE / 2, 7, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Draw Player
      ctx.fillStyle = s.powerTicks > 0 ? "#FFFFFF" : "#F6F3EA";
      ctx.beginPath();
      ctx.arc(
        s.player.x * TILE + TILE / 2,
        s.player.y * TILE + TILE / 2,
        11,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.strokeStyle = "#C1121F";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Draw Enemies
      for (const e of s.enemies) {
        ctx.fillStyle = s.powerTicks > 0 ? "#B8B5AE" : "#C1121F";
        ctx.fillRect(e.x * TILE + 5, e.y * TILE + 5, TILE - 10, TILE - 10);
        ctx.fillStyle = "#F6F3EA";
        ctx.fillRect(e.x * TILE + 9, e.y * TILE + 10, 4, 4);
        ctx.fillRect(e.x * TILE + 19, e.y * TILE + 10, 4, 4);
      }
    };

    draw();
    if (phase !== "playing") return;

    let tickCount = 0;
    const interval = window.setInterval(() => {
      const s = stateRef.current;
      tickCount += 1;

      const canMove = (x: number, y: number) =>
        y >= 0 && y < ROWS && x >= 0 && x < COLS && s.grid[y][x] !== 1;

      const prevPlayer = { x: s.player.x, y: s.player.y };

      if (canMove(s.player.x + s.nextDir.x, s.player.y + s.nextDir.y)) {
        s.dir = { ...s.nextDir };
      }
      if (canMove(s.player.x + s.dir.x, s.player.y + s.dir.y)) {
        s.player.x += s.dir.x;
        s.player.y += s.dir.y;
      }

      const cell = s.grid[s.player.y][s.player.x];
      if (cell === 0) {
        s.grid[s.player.y][s.player.x] = 2;
        s.score += 10;
        setScore(s.score);
      } else if (cell === 3) {
        s.grid[s.player.y][s.player.x] = 2;
        s.score += 50;
        s.powerTicks = 25;
        setScore(s.score);
      }

      const resolveCollisions = (prevEnemies?: Vec[]): boolean => {
        const spawns = MAZE_ENEMY_SPAWNS[s.levelIdx];
        for (let i = 0; i < s.enemies.length; i++) {
          const e = s.enemies[i];
          const sameTile = e.x === s.player.x && e.y === s.player.y;
          const swapped = prevEnemies
            ? isHeadOnSwap(prevPlayer, s.player, prevEnemies[i], e)
            : false;
          if (sameTile || swapped) {
            if (s.powerTicks > 0) {
              s.score += 100;
              setScore(s.score);
              const respawn = spawns[i] ?? spawns[0];
              e.x = respawn.x;
              e.y = respawn.y;
            } else {
              s.lives -= 1;
              setLives(s.lives);
              if (s.lives <= 0) {
                setPhase("game_over");
                finishSession("game_over");
                return true;
              }
              s.player = { x: 1, y: 1 };
              s.dir = { x: 0, y: 0 };
              s.nextDir = { x: 0, y: 0 };
              s.enemies = spawns.map((sp) => ({ ...sp }));
              return true;
            }
          }
        }
        return false;
      };

      // Check collision immediately after player movement (prevents tunneling)
      if (resolveCollisions()) {
        draw();
        return;
      }

      if (s.powerTicks > 0) s.powerTicks -= 1;

      const prevEnemies = s.enemies.map((e) => ({ x: e.x, y: e.y }));

      // Move enemies every 2nd tick (chaser AI towards player when not powered)
      if (tickCount % 2 === 0) {
        const dirs: Vec[] = [
          { x: 1, y: 0 },
          { x: -1, y: 0 },
          { x: 0, y: 1 },
          { x: 0, y: -1 },
        ];
        for (const e of s.enemies) {
          const valid = dirs.filter((d) => canMove(e.x + d.x, e.y + d.y));
          if (valid.length > 0) {
            valid.sort((a, b) => {
              const distA = Math.abs(e.x + a.x - s.player.x) + Math.abs(e.y + a.y - s.player.y);
              const distB = Math.abs(e.x + b.x - s.player.x) + Math.abs(e.y + b.y - s.player.y);
              return s.powerTicks > 0 ? distB - distA : distA - distB;
            });
            const pick = Math.random() < 0.75 ? valid[0] : valid[Math.floor(Math.random() * valid.length)];
            e.x += pick.x;
            e.y += pick.y;
          }
        }
      }

      // Check collision after enemy movement (including head-on swap detection)
      if (resolveCollisions(prevEnemies)) {
        draw();
        return;
      }

      // Check remaining pellets
      let remaining = 0;
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (s.grid[r][c] === 0 || s.grid[r][c] === 3) remaining++;
        }
      }

      if (remaining === 0) {
        s.score += 200;
        setScore(s.score);
        if (s.levelIdx + 1 < MAZE_LEVELS.length) {
          loadLevel(s.levelIdx + 1, false);
        } else {
          setPhase("won");
          finishSession("completed");
        }
      }

      draw();
    }, 150);

    return () => window.clearInterval(interval);
  }, [phase, finishSession, loadLevel]);

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-md flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase">
        <span>Skor: <strong className="text-crimson">{score}</strong></span>
        <span>Level: {level}/{MAZE_LEVELS.length}</span>
        <span>Nyawa: {"♥".repeat(Math.max(0, lives))}</span>
        {phase === "playing" || phase === "paused" ? (
          <button
            type="button"
            onClick={() => setPhase((p) => (p === "playing" ? "paused" : "playing"))}
            className="border border-paper/40 px-2.5 py-1 text-[11px] hover:bg-crimson"
          >
            {phase === "playing" ? "Jeda" : "Lanjut"}
          </button>
        ) : null}
      </div>

      <div className="relative w-full max-w-[416px]">
        <canvas
          ref={canvasRef}
          width={COLS * TILE}
          height={ROWS * TILE}
          className="h-auto w-full border-2 border-paper/30 bg-ink"
        />

        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/85 p-4 text-center">
            <p className="font-display text-2xl font-bold text-paper">
              {phase === "ready" && "Maze Chaser"}
              {phase === "paused" && "Permainan Dijeda"}
              {phase === "won" && "Semua Labirin Selesai!"}
              {phase === "game_over" && "Game Over"}
            </p>
            <p className="mt-1 font-mono text-xs text-paper/80">
              {phase === "ready"
                ? "Kumpulkan semua titik & permata merah. Hindari bot penjaga!"
                : `Skor Akhir: ${score}`}
            </p>
            <button
              type="button"
              onClick={phase === "paused" ? () => setPhase("playing") : startGame}
              className="mt-4 border-2 border-paper bg-crimson px-5 py-2 font-mono text-xs font-bold uppercase tracking-wider text-white hover:bg-crimson-dark"
            >
              {phase === "paused" ? "Lanjutkan" : phase === "ready" ? "Mulai Bermain" : "Main Lagi"}
            </button>
          </div>
        )}
      </div>

      {/* Mobile Touch D-Pad */}
      <div className="grid grid-cols-3 gap-2 sm:hidden" aria-label="Kontrol Arah">
        <div />
        <button type="button" onClick={() => setDirection(0, -1)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">▲</button>
        <div />
        <button type="button" onClick={() => setDirection(-1, 0)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">◀</button>
        <button type="button" onClick={() => setDirection(0, 1)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">▼</button>
        <button type="button" onClick={() => setDirection(1, 0)} className="border border-paper/40 bg-white/10 px-4 py-2 font-mono text-sm">▶</button>
      </div>
    </div>
  );
}

