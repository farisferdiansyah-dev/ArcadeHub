"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

const W = 440;
const H = 380;

interface Bullet { x: number; y: number; vy: number; fromEnemy?: boolean }
interface Enemy { x: number; y: number; w: number; h: number; hp: number; maxHp: number; vx: number; boss?: boolean }

export default function SpaceDefenderGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "game_over">("playing");
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [hp, setHp] = useState(3);

  const keysRef = useRef<{ left: boolean; right: boolean; fire: boolean }>({
    left: false,
    right: false,
    fire: false,
  });

  const stateRef = useRef({
    px: W / 2,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    score: 0,
    wave: 1,
    hp: 3,
    cooldown: 0,
    enemyFireTimer: 40,
    startTime: Date.now(),
    sessionReported: false,
  });

  const spawnWave = useCallback((waveNum: number) => {
    const s = stateRef.current;
    s.enemies = [];
    if (waveNum % 3 === 0) {
      // Command Boss wave
      s.enemies.push({
        x: W / 2 - 48,
        y: 36,
        w: 96,
        h: 34,
        hp: 10 + waveNum * 2,
        maxHp: 10 + waveNum * 2,
        vx: 1.6 + waveNum * 0.15,
        boss: true,
      });
    } else {
      const cols = 6;
      const rows = Math.min(3, 1 + Math.floor(waveNum / 2));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          s.enemies.push({
            x: 34 + c * 62,
            y: 34 + r * 38,
            w: 36,
            h: 22,
            hp: waveNum >= 4 ? 2 : 1,
            maxHp: waveNum >= 4 ? 2 : 1,
            vx: (1.1 + waveNum * 0.2) * (r % 2 === 0 ? 1 : -1),
          });
        }
      }
    }
    s.wave = waveNum;
    setWave(waveNum);
  }, []);

  const finishSession = useCallback(() => {
    const s = stateRef.current;
    if (s.sessionReported) return;
    s.sessionReported = true;
    const durationSeconds = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
    onSessionEnd({
      score: s.score,
      durationSeconds,
      sessionId: createSessionId("space-defender"),
      outcome: "game_over",
    });
    onStateChange?.("game_over");
  }, [onSessionEnd, onStateChange]);

  const startGame = useCallback(() => {
    keysRef.current = { left: false, right: false, fire: false };
    const s = stateRef.current;
    s.px = W / 2;
    s.bullets = [];
    s.score = 0;
    s.hp = 3;
    s.cooldown = 0;
    s.enemyFireTimer = 40;
    s.startTime = Date.now();
    s.sessionReported = false;
    setScore(0);
    setHp(3);
    spawnWave(1);
    setPhase("playing");
    onStateChange?.("playing");
  }, [spawnWave, onStateChange]);

  useEffect(() => {
    spawnWave(1);
    onStateChange?.("playing");
  }, [spawnWave, onStateChange]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "P") {
        setPhase((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
        return;
      }
      if (phase !== "playing") return;
      if (["ArrowLeft", "ArrowRight", "ArrowUp", " "].includes(e.key)) e.preventDefault();
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysRef.current.left = true;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysRef.current.right = true;
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") keysRef.current.fire = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") keysRef.current.left = false;
      if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") keysRef.current.right = false;
      if (e.key === " " || e.key === "ArrowUp" || e.key === "w" || e.key === "W") keysRef.current.fire = false;
    };
    const clearKeys = () => {
      keysRef.current = { left: false, right: false, fire: false };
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

    const render = () => {
      const s = stateRef.current;
      ctx.fillStyle = "#171717";
      ctx.fillRect(0, 0, W, H);

      // Subtle star dots
      ctx.fillStyle = "rgba(246,243,234,0.22)";
      for (let i = 0; i < 24; i++) {
        ctx.fillRect((i * 73) % W, (i * 41) % H, 2, 2);
      }

      // Player ship
      ctx.fillStyle = "#F6F3EA";
      ctx.beginPath();
      ctx.moveTo(s.px, H - 40);
      ctx.lineTo(s.px - 16, H - 16);
      ctx.lineTo(s.px + 16, H - 16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#C1121F";
      ctx.fillRect(s.px - 3, H - 28, 6, 10);

      // Enemies
      for (const e of s.enemies) {
        ctx.fillStyle = e.boss ? "#C1121F" : "#F6F3EA";
        ctx.fillRect(e.x, e.y, e.w, e.h);
        ctx.strokeStyle = "#171717";
        ctx.lineWidth = 2;
        ctx.strokeRect(e.x, e.y, e.w, e.h);
        if (e.boss) {
          ctx.fillStyle = "#F6F3EA";
          ctx.fillRect(e.x, e.y - 8, (e.w * e.hp) / e.maxHp, 4);
        }
      }

      // Bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.fromEnemy ? "#C1121F" : "#FFFFFF";
        ctx.fillRect(b.x - 2, b.y - 6, 4, 12);
      }
    };

    const step = (now: number) => {
      const dt = lastTs ? Math.min(2, Math.max(0.25, (now - lastTs) / 16.667)) : 1;
      lastTs = now;
      const s = stateRef.current;
      const k = keysRef.current;

      if (k.left) s.px = Math.max(20, s.px - 4.8 * dt);
      if (k.right) s.px = Math.min(W - 20, s.px + 4.8 * dt);

      if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
      if (k.fire && s.cooldown === 0) {
        s.bullets.push({ x: s.px, y: H - 42, vy: -7 });
        s.cooldown = 11;
      }

      // Move enemies
      for (const e of s.enemies) {
        e.x += e.vx * dt;
        if (e.x <= 8) {
          e.x = 8;
          e.vx = Math.abs(e.vx);
          e.y += e.boss ? 6 : 12;
        } else if (e.x + e.w >= W - 8) {
          e.x = W - 8 - e.w;
          e.vx = -Math.abs(e.vx);
          e.y += e.boss ? 6 : 12;
        }
        if (e.y + e.h >= H - 42) {
          s.hp = 0;
          setHp(0);
          setPhase("game_over");
          finishSession();
          render();
          return;
        }
      }

      // Enemy shoots
      s.enemyFireTimer -= dt;
      if (s.enemyFireTimer <= 0 && s.enemies.length > 0) {
        const shooter = s.enemies[Math.floor(Math.random() * s.enemies.length)];
        s.bullets.push({
          x: shooter.x + shooter.w / 2,
          y: shooter.y + shooter.h + 4,
          vy: 3.6 + s.wave * 0.2,
          fromEnemy: true,
        });
        s.enemyFireTimer = Math.max(18, 48 - s.wave * 4);
      }

      // Update bullets & collisions
      const nextBullets: Bullet[] = [];
      for (const b of s.bullets) {
        b.y += b.vy * dt;
        if (b.y < -10 || b.y > H + 10) continue;

        if (b.fromEnemy) {
          if (Math.abs(b.x - s.px) < 16 && b.y >= H - 40 && b.y <= H - 14) {
            s.hp -= 1;
            setHp(s.hp);
            if (s.hp <= 0) {
              setPhase("game_over");
              finishSession();
              render();
              return;
            }
            continue;
          }
        } else {
          let hit = false;
          for (let i = s.enemies.length - 1; i >= 0; i--) {
            const e = s.enemies[i];
            if (b.x >= e.x && b.x <= e.x + e.w && b.y >= e.y && b.y <= e.y + e.h) {
              e.hp -= 1;
              hit = true;
              if (e.hp <= 0) {
                s.score += e.boss ? 250 : 25;
                setScore(s.score);
                s.enemies.splice(i, 1);
              }
              break;
            }
          }
          if (hit) continue;
        }
        nextBullets.push(b);
      }
      s.bullets = nextBullets;

      if (s.enemies.length === 0) {
        spawnWave(s.wave + 1);
      }

      render();
      rafId = window.requestAnimationFrame(step);
    };

    render();
    if (phase === "playing") {
      rafId = window.requestAnimationFrame(step);
    }
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, finishSession, spawnWave]);

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-[440px] flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase">
        <span>Skor: <strong className="text-crimson">{score}</strong></span>
        <span>Gelombang: {wave}</span>
        <span>HP: {"♥".repeat(Math.max(0, hp))}</span>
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

      <div className="relative w-full max-w-[440px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="h-auto w-full border-2 border-paper/30 bg-ink"
        />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/85 p-4 text-center">
            <p className="font-display text-2xl font-bold text-paper">
              {phase === "ready" && "Space Defender"}
              {phase === "paused" && "Permainan Dijeda"}
              {phase === "game_over" && "Game Over"}
            </p>
            <p className="mt-1 font-mono text-xs text-paper/80">
              {phase === "ready"
                ? "Tembak gelombang musuh & kalahkan Bos Komando di gelombang ke-3!"
                : `Skor Akhir: ${score} · Gelombang ${wave}`}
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

      {/* Mobile Touch Controls */}
      <div className="flex w-full max-w-[440px] items-center justify-between gap-2 sm:hidden">
        <div className="flex gap-2">
          <button
            type="button"
            onPointerDown={() => (keysRef.current.left = true)}
            onPointerUp={() => (keysRef.current.left = false)}
            onPointerLeave={() => (keysRef.current.left = false)}
            onPointerCancel={() => (keysRef.current.left = false)}
            className="border border-paper/40 bg-white/10 px-5 py-2.5 font-mono text-sm"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => (keysRef.current.right = true)}
            onPointerUp={() => (keysRef.current.right = false)}
            onPointerLeave={() => (keysRef.current.right = false)}
            onPointerCancel={() => (keysRef.current.right = false)}
            className="border border-paper/40 bg-white/10 px-5 py-2.5 font-mono text-sm"
          >
            ▶
          </button>
        </div>
        <button
          type="button"
          onPointerDown={() => (keysRef.current.fire = true)}
          onPointerUp={() => (keysRef.current.fire = false)}
          onPointerLeave={() => (keysRef.current.fire = false)}
          onPointerCancel={() => (keysRef.current.fire = false)}
          className="border-2 border-paper bg-crimson px-5 py-2.5 font-mono text-xs font-bold uppercase text-white"
        >
          Tembak
        </button>
      </div>
    </div>
  );
}

