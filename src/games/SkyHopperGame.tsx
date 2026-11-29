"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

const W = 380;
const H = 440;

interface Platform {
  x: number;
  y: number;
  w: number;
  moving?: boolean;
  vx?: number;
}

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
}

function buildInitialPlatforms(): Platform[] {
  const plats: Platform[] = [{ x: W / 2 - 46, y: H - 24, w: 92 }];
  for (let i = 1; i <= 8; i++) {
    const w = 72;
    plats.push({
      x: 6 + Math.random() * (W - w - 12),
      y: H - 24 - i * 54,
      w,
      moving: i > 4 && i % 3 === 0,
      vx: 1.4,
    });
  }
  return plats;
}

function buildInitialObstacles(): Obstacle[] {
  return [
    { x: 40, y: H - 280, w: 30, h: 12, vx: 1.4 },
  ];
}

export function didLandOnPlatform(
  px: number,
  prevY: number,
  currY: number,
  vy: number,
  p: { x: number; y: number; w: number }
): boolean {
  if (vy <= 0) return false;
  return px + 10 >= p.x && px - 10 <= p.x + p.w && prevY <= p.y + 4 && currY >= p.y;
}

export default function SkyHopperGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "game_over">("playing");
  const [score, setScore] = useState(0);

  const keysRef = useRef({ left: false, right: false, boost: false });
  const stateRef = useRef({
    px: W / 2,
    py: H - 60,
    vx: 0,
    vy: -10.5,
    canBoost: true,
    cameraClimb: 0,
    platforms: buildInitialPlatforms(),
    obstacles: buildInitialObstacles(),
    score: 0,
    startTime: Date.now(),
    sessionReported: false,
  });

  const finishSession = useCallback(() => {
    const s = stateRef.current;
    if (s.sessionReported) return;
    s.sessionReported = true;
    const dur = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
    onSessionEnd({
      score: s.score,
      durationSeconds: dur,
      sessionId: createSessionId("sky-hopper"),
      outcome: "game_over",
    });
    onStateChange?.("game_over");
  }, [onSessionEnd, onStateChange]);

  const startGame = useCallback(() => {
    keysRef.current = { left: false, right: false, boost: false };
    const s = stateRef.current;
    s.px = W / 2;
    s.py = H - 60;
    s.vx = 0;
    s.vy = -10.5;
    s.canBoost = true;
    s.cameraClimb = 0;
    s.platforms = buildInitialPlatforms();
    s.obstacles = buildInitialObstacles();
    s.score = 0;
    s.startTime = Date.now();
    s.sessionReported = false;
    setScore(0);
    setPhase("playing");
    onStateChange?.("playing");
  }, [onStateChange]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "P") {
        setPhase((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
        return;
      }
      if (phase !== "playing") return;
      if (["ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysRef.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysRef.current.right = true;
      if (e.key === " ") keysRef.current.boost = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysRef.current.right = false;
      if (e.key === " ") keysRef.current.boost = false;
    };
    const clearKeys = () => {
      keysRef.current = { left: false, right: false, boost: false };
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clearKeys);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clearKeys);
    };
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastTs = 0;
    const draw = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#171717";
      ctx.fillRect(0, 0, W, H);

      for (const p of s.platforms) {
        ctx.fillStyle = p.moving ? "#C1121F" : "#F6F3EA";
        ctx.fillRect(p.x, p.y, p.w, 10);
      }

      // Moving hazard obstacles
      for (const ob of s.obstacles) {
        ctx.fillStyle = "#C1121F";
        ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
        ctx.strokeStyle = "#F6F3EA";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
      }

      // Jumper character
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(s.px - 11, s.py - 22, 22, 22);
      ctx.fillStyle = s.canBoost ? "#C1121F" : "#B8B5AE";
      ctx.fillRect(s.px - 11, s.py - 16, 22, 5);
    };

    const tick = (now: number) => {
      const dt = lastTs ? Math.min(2, Math.max(0.25, (now - lastTs) / 16.667)) : 1;
      lastTs = now;
      const s = stateRef.current;
      const k = keysRef.current;

      if (k.left) s.vx = -4.6;
      else if (k.right) s.vx = 4.6;
      else s.vx *= Math.pow(0.82, dt);

      if (k.boost && s.canBoost && s.vy > -3) {
        s.vy = -9.4;
        s.canBoost = false;
        k.boost = false;
      }

      s.px += s.vx * dt;
      if (s.px < 0) s.px = W;
      if (s.px > W) s.px = 0;

      const prevY = s.py;
      s.vy = Math.min(13, s.vy + 0.36 * dt);
      s.py += s.vy * dt;

      // Move moving platforms with clamped bounds
      for (const p of s.platforms) {
        if (p.moving && p.vx) {
          p.x += p.vx * dt;
          if (p.x <= 4) {
            p.x = 4;
            p.vx = Math.abs(p.vx);
          } else if (p.x + p.w >= W - 4) {
            p.x = W - 4 - p.w;
            p.vx = -Math.abs(p.vx);
          }
        }
      }

      // Move hazard obstacles and check collision
      for (const ob of s.obstacles) {
        ob.x += ob.vx * dt;
        if (ob.x <= 8) {
          ob.x = 8;
          ob.vx = Math.abs(ob.vx);
        } else if (ob.x + ob.w >= W - 8) {
          ob.x = W - 8 - ob.w;
          ob.vx = -Math.abs(ob.vx);
        }
        const hitOb =
          s.px + 9 >= ob.x &&
          s.px - 9 <= ob.x + ob.w &&
          s.py >= ob.y &&
          s.py - 20 <= ob.y + ob.h;
        if (hitOb) {
          setPhase("game_over");
          finishSession();
          draw();
          return;
        }
      }

      // Swept platform landing (prevents high-speed tunneling)
      if (s.vy > 0) {
        for (const p of s.platforms) {
          if (didLandOnPlatform(s.px, prevY, s.py, s.vy, p)) {
            s.py = p.y;
            s.vy = -10.6;
            s.canBoost = true;
            break;
          }
        }
      }

      // Scroll camera upward
      if (s.py < H * 0.42) {
        const dy = H * 0.42 - s.py;
        s.py = H * 0.42;
        s.cameraClimb += dy;

        for (const p of s.platforms) {
          p.y += dy;
        }
        for (const ob of s.obstacles) {
          ob.y += dy;
        }
        s.platforms = s.platforms.filter((p) => p.y < H + 12);
        s.obstacles = s.obstacles.filter((ob) => ob.y < H + 20);

        const speedScale = Math.min(3.0, 1.4 + s.score / 1800);
        const widthScale = Math.max(48, 72 - Math.floor(s.score / 800) * 4);
        while (s.platforms.length < 9) {
          const highestY = s.platforms.length
            ? Math.min(...s.platforms.map((p) => p.y))
            : H * 0.42;
          s.platforms.push({
            x: 6 + Math.random() * (W - widthScale - 12),
            y: highestY - (48 + Math.random() * 14),
            w: widthScale,
            moving: s.score > 250 && Math.random() < 0.35,
            vx: speedScale * (Math.random() < 0.5 ? 1 : -1),
          });
        }
        if (s.obstacles.length < 2 && Math.random() < 0.06) {
          s.obstacles.push({
            x: 16 + Math.random() * (W - 64),
            y: -24,
            w: 30,
            h: 12,
            vx: (1.5 + Math.min(1.8, s.score / 1500)) * (Math.random() < 0.5 ? 1 : -1),
          });
        }
      }

      // Update altitude score immediately as player climbs
      const currentAltitude = Math.max(0, Math.round(s.cameraClimb + (H - 60 - s.py)));
      if (currentAltitude > s.score) {
        s.score = currentAltitude;
        setScore(s.score);
      }

      if (s.py > H + 30) {
        setPhase("game_over");
        finishSession();
        draw();
        return;
      }

      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    draw();
    if (phase === "playing") {
      rafId = window.requestAnimationFrame(tick);
    }
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, finishSession]);

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-[380px] items-center justify-between font-mono text-xs uppercase">
        <span>Ketinggian: <strong className="text-crimson">{score}</strong></span>
        {(phase === "playing" || phase === "paused") && (
          <button
            type="button"
            onClick={() => setPhase((p) => (p === "playing" ? "paused" : "playing"))}
            className="border border-paper/40 px-2.5 py-1 text-[11px] hover:bg-crimson"
          >
            {phase === "playing" ? "Jeda" : "Lanjut"}
          </button>
        )}
      </div>

      <div className="relative w-full max-w-[380px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="h-auto w-full border-2 border-paper/30 bg-ink"
        />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/85 p-4 text-center">
            <p className="font-display text-2xl font-bold text-paper">
              {phase === "ready" && "Sky Hopper"}
              {phase === "paused" && "Dijeda"}
              {phase === "game_over" && "Jatuh! Game Over"}
            </p>
            <p className="mt-1 font-mono text-xs text-paper/80">
              {phase === "ready"
                ? "Arahkan karakter ke kiri/kanan untuk melompat naik ke langit."
                : `Skor Ketinggian: ${score}`}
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

      <div className="flex gap-3 sm:hidden">
        <button
          type="button"
          onPointerDown={() => (keysRef.current.left = true)}
          onPointerUp={() => (keysRef.current.left = false)}
          onPointerLeave={() => (keysRef.current.left = false)}
          onPointerCancel={() => (keysRef.current.left = false)}
          className="border border-paper/40 bg-white/10 px-5 py-2.5 font-mono text-sm"
        >
          ◀ Kiri
        </button>
        <button
          type="button"
          onPointerDown={() => (keysRef.current.boost = true)}
          onPointerUp={() => (keysRef.current.boost = false)}
          onPointerCancel={() => (keysRef.current.boost = false)}
          className="border-2 border-paper bg-crimson px-4 py-2.5 font-mono text-xs font-bold uppercase text-white"
        >
          Boost
        </button>
        <button
          type="button"
          onPointerDown={() => (keysRef.current.right = true)}
          onPointerUp={() => (keysRef.current.right = false)}
          onPointerLeave={() => (keysRef.current.right = false)}
          onPointerCancel={() => (keysRef.current.right = false)}
          className="border border-paper/40 bg-white/10 px-5 py-2.5 font-mono text-sm"
        >
          Kanan ▶
        </button>
      </div>
    </div>
  );
}

