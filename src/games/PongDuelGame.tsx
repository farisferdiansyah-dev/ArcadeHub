"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createSessionId, EmbeddedGameProps } from "@/lib/gameRuntime";

const W = 460;
const H = 300;
const PADDLE_H = 62;
const PADDLE_W = 10;
const BALL_R = 7;
const WIN_SCORE = 5;

export interface PongBallState {
  bx: number;
  by: number;
  vx: number;
  vy: number;
  p1y: number;
  p2y: number;
}

export function stepPongBallPhysics(s: PongBallState, dt = 1): void {
  s.bx += s.vx * dt;
  s.by += s.vy * dt;

  // Clamp top/bottom walls and enforce inward velocity sign
  if (s.by <= BALL_R) {
    s.by = BALL_R;
    s.vy = Math.abs(s.vy);
  } else if (s.by >= H - BALL_R) {
    s.by = H - BALL_R;
    s.vy = -Math.abs(s.vy);
  }

  // Left paddle collision (only when moving left, with separation)
  if (
    s.vx < 0 &&
    s.bx - BALL_R <= 14 + PADDLE_W &&
    s.bx + BALL_R >= 14 &&
    s.by + BALL_R >= s.p1y &&
    s.by - BALL_R <= s.p1y + PADDLE_H
  ) {
    s.bx = 14 + PADDLE_W + BALL_R;
    s.vx = Math.min(8.5, Math.abs(s.vx) * 1.06);
    s.vy = ((s.by - (s.p1y + PADDLE_H / 2)) / (PADDLE_H / 2)) * 4.5;
  }

  // Right paddle collision (only when moving right, with separation)
  if (
    s.vx > 0 &&
    s.bx + BALL_R >= W - 24 &&
    s.bx - BALL_R <= W - 24 + PADDLE_W &&
    s.by + BALL_R >= s.p2y &&
    s.by - BALL_R <= s.p2y + PADDLE_H
  ) {
    s.bx = W - 24 - BALL_R;
    s.vx = -Math.min(8.5, Math.abs(s.vx) * 1.06);
    s.vy = ((s.by - (s.p2y + PADDLE_H / 2)) / (PADDLE_H / 2)) * 4.5;
  }
}

export default function PongDuelGame({ onSessionEnd, onStateChange }: EmbeddedGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<"ai" | "2p">("ai");
  const [phase, setPhase] = useState<"ready" | "playing" | "paused" | "finished">("playing");
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [winner, setWinner] = useState<string | null>(null);

  const keysRef = useRef({ w: false, s: false, up: false, down: false });
  const stateRef = useRef({
    p1y: H / 2 - PADDLE_H / 2,
    p2y: H / 2 - PADDLE_H / 2,
    bx: W / 2,
    by: H / 2,
    vx: 4.2,
    vy: 2.5,
    s1: 0,
    s2: 0,
    startTime: Date.now(),
    sessionReported: false,
  });

  const resetBall = (dir: number) => {
    const s = stateRef.current;
    s.bx = W / 2;
    s.by = H / 2;
    s.vx = 4.2 * dir;
    s.vy = (Math.random() * 4 - 2) || 1.8;
  };

  const finishMatch = useCallback(
    (p1Won: boolean) => {
      const s = stateRef.current;
      setWinner(p1Won ? "Pemain 1 Menang!" : mode === "ai" ? "AI Menang!" : "Pemain 2 Menang!");
      setPhase("finished");
      if (s.sessionReported) return;
      s.sessionReported = true;
      const dur = Math.max(1, Math.round((Date.now() - s.startTime) / 1000));
      onSessionEnd({
        score: s.s1 * 100,
        durationSeconds: dur,
        sessionId: createSessionId("pong-duel"),
        outcome: p1Won ? "completed" : "game_over",
      });
      onStateChange?.(p1Won ? "completed" : "game_over");
    },
    [mode, onSessionEnd, onStateChange]
  );

  const startMatch = useCallback((nextMode: "ai" | "2p" = mode) => {
    keysRef.current = { w: false, s: false, up: false, down: false };
    setMode(nextMode);
    const s = stateRef.current;
    s.p1y = H / 2 - PADDLE_H / 2;
    s.p2y = H / 2 - PADDLE_H / 2;
    s.s1 = 0;
    s.s2 = 0;
    s.startTime = Date.now();
    s.sessionReported = false;
    resetBall(1);
    setScores([0, 0]);
    setWinner(null);
    setPhase("playing");
    onStateChange?.("playing");
  }, [mode, onStateChange]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "p" || e.key === "P") {
        setPhase((prev) => (prev === "playing" ? "paused" : prev === "paused" ? "playing" : prev));
        return;
      }
      if (phase !== "playing") return;
      if (["ArrowUp", "ArrowDown"].includes(e.key)) e.preventDefault();
      if (e.key === "w" || e.key === "W") keysRef.current.w = true;
      if (e.key === "s" || e.key === "S") keysRef.current.s = true;
      if (e.key === "ArrowUp") keysRef.current.up = true;
      if (e.key === "ArrowDown") keysRef.current.down = true;
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "w" || e.key === "W") keysRef.current.w = false;
      if (e.key === "s" || e.key === "S") keysRef.current.s = false;
      if (e.key === "ArrowUp") keysRef.current.up = false;
      if (e.key === "ArrowDown") keysRef.current.down = false;
    };
    const clearKeys = () => {
      keysRef.current = { w: false, s: false, up: false, down: false };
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

      ctx.strokeStyle = "rgba(246,243,234,0.25)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(W / 2, 0);
      ctx.lineTo(W / 2, H);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#F6F3EA";
      ctx.fillRect(14, s.p1y, PADDLE_W, PADDLE_H);
      ctx.fillRect(W - 24, s.p2y, PADDLE_W, PADDLE_H);

      ctx.fillStyle = "#C1121F";
      ctx.beginPath();
      ctx.arc(s.bx, s.by, BALL_R, 0, Math.PI * 2);
      ctx.fill();
    };

    const tick = (now: number) => {
      const dt = lastTs ? Math.min(2, Math.max(0.25, (now - lastTs) / 16.667)) : 1;
      lastTs = now;
      const s = stateRef.current;
      const k = keysRef.current;

      if (k.w || (mode === "ai" && k.up)) s.p1y = Math.max(4, s.p1y - 5 * dt);
      if (k.s || (mode === "ai" && k.down)) s.p1y = Math.min(H - PADDLE_H - 4, s.p1y + 5 * dt);

      if (mode === "2p") {
        if (k.up) s.p2y = Math.max(4, s.p2y - 5 * dt);
        if (k.down) s.p2y = Math.min(H - PADDLE_H - 4, s.p2y + 5 * dt);
      } else {
        const center = s.p2y + PADDLE_H / 2;
        if (center < s.by - 8) s.p2y = Math.min(H - PADDLE_H - 4, s.p2y + 3.6 * dt);
        else if (center > s.by + 8) s.p2y = Math.max(4, s.p2y - 3.6 * dt);
      }

      stepPongBallPhysics(s, dt);

      if (s.bx < 0) {
        s.s2 += 1;
        setScores([s.s1, s.s2]);
        if (s.s2 >= WIN_SCORE) {
          finishMatch(false);
          draw();
          return;
        }
        resetBall(1);
      } else if (s.bx > W) {
        s.s1 += 1;
        setScores([s.s1, s.s2]);
        if (s.s1 >= WIN_SCORE) {
          finishMatch(true);
          draw();
          return;
        }
        resetBall(-1);
      }

      draw();
      rafId = window.requestAnimationFrame(tick);
    };

    draw();
    if (phase === "playing") rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, mode, finishMatch]);

  return (
    <div className="flex flex-col items-center gap-4 bg-ink p-4 text-paper">
      <div className="flex w-full max-w-[460px] flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => startMatch("ai")}
            className={`border px-2.5 py-1 text-[11px] ${mode === "ai" ? "border-paper bg-crimson text-white" : "border-paper/30"}`}
          >
            1P vs AI
          </button>
          <button
            type="button"
            onClick={() => startMatch("2p")}
            className={`border px-2.5 py-1 text-[11px] ${mode === "2p" ? "border-paper bg-crimson text-white" : "border-paper/30"}`}
          >
            2 Pemain
          </button>
        </div>
        <span className="font-bold">
          P1 <strong className="text-crimson">{scores[0]}</strong> : <strong className="text-crimson">{scores[1]}</strong> {mode === "ai" ? "AI" : "P2"}
        </span>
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

      <div className="relative w-full max-w-[460px]">
        <canvas ref={canvasRef} width={W} height={H} className="h-auto w-full border-2 border-paper/30 bg-ink" />
        {phase !== "playing" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-ink/85 p-4 text-center">
            <p className="font-display text-2xl font-bold text-paper">
              {phase === "ready" && "Pong Duel"}
              {phase === "paused" && "Dijeda"}
              {phase === "finished" && winner}
            </p>
            <p className="mt-1 font-mono text-xs text-paper/80">
              Pertama mencapai {WIN_SCORE} poin menang. (P1: W/S · P2: ▲/▼)
            </p>
            <button
              type="button"
              onClick={phase === "paused" ? () => setPhase("playing") : () => startMatch(mode)}
              className="mt-4 border-2 border-paper bg-crimson px-5 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-crimson-dark"
            >
              {phase === "paused" ? "Lanjut" : phase === "ready" ? "Mulai Pertandingan" : "Main Lagi"}
            </button>
          </div>
        )}
      </div>

      <div className="flex gap-4 sm:hidden">
        <button
          type="button"
          onPointerDown={() => (keysRef.current.w = true)}
          onPointerUp={() => (keysRef.current.w = false)}
          onPointerLeave={() => (keysRef.current.w = false)}
          onPointerCancel={() => (keysRef.current.w = false)}
          className="border border-paper/40 bg-white/10 px-6 py-2 font-mono text-xs"
        >
          ▲ Atas
        </button>
        <button
          type="button"
          onPointerDown={() => (keysRef.current.s = true)}
          onPointerUp={() => (keysRef.current.s = false)}
          onPointerLeave={() => (keysRef.current.s = false)}
          onPointerCancel={() => (keysRef.current.s = false)}
          className="border border-paper/40 bg-white/10 px-6 py-2 font-mono text-xs"
        >
          ▼ Bawah
        </button>
      </div>
    </div>
  );
}

