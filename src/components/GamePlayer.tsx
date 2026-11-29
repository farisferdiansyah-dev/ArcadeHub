"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Game } from "@/types";
import { GameArtwork } from "./GameArtwork";
import { GameRuntimeHost } from "./GameRuntimeHost";
import { useAuth } from "./AuthProvider";
import { recordPlayHistory } from "@/services/history";
import { getRegistryEntryBySlug } from "@/lib/gameRegistry";
import {
  GameLifecycleState,
  GameSessionPayload,
  getRuntimeCapabilities,
} from "@/lib/gameRuntime";

const LIFECYCLE_LABELS: Record<GameLifecycleState, string> = {
  idle: "Panggung Permainan",
  loading: "Memuat Permainan",
  playing: "Sedang Dimainkan",
  paused: "Permainan Dijeda",
  completed: "Permainan Selesai",
  game_over: "Game Over",
  error: "Terjadi Kesalahan",
};

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useAuth();
  const [isPlaying, setIsPlaying] = useState(false);
  const [lifecycleState, setLifecycleState] = useState<GameLifecycleState>("idle");
  const [instanceKey, setInstanceKey] = useState(0);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const registryEntry = getRegistryEntryBySlug(game.slug);
  const runtimeType = registryEntry?.runtime || "static_html5";
  const capabilities = getRuntimeCapabilities(runtimeType);
  const isIframeRuntime = capabilities.isolatedIframe;

  const persistSession = useCallback(
    (payload: GameSessionPayload) => {
      if (!user) return;
      recordPlayHistory(
        user.id,
        game.id,
        payload.durationSeconds,
        payload.score,
        payload.sessionId
      )
        .then((saved) => {
          if (saved) {
            setSyncNotice(`Skor (${payload.score}) & riwayat sesi tersimpan.`);
          }
        })
        .catch(() => {
          setSyncNotice("Gagal menyinkronkan skor ke cloud.");
        });
    },
    [user, game.id]
  );

  useEffect(() => {
    if (!isPlaying || !isIframeRuntime) return;

    function handleMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (
        iframeRef.current?.contentWindow &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }
      const payload = event.data as {
        type?: string;
        slug?: string;
        score?: number;
        durationSeconds?: number;
        sessionId?: string;
      } | null;

      if (!payload || payload.type !== "ARCADEHUB_SESSION_END" || payload.slug !== game.slug) {
        return;
      }

      persistSession({
        score: typeof payload.score === "number" ? payload.score : 0,
        durationSeconds: typeof payload.durationSeconds === "number" ? payload.durationSeconds : 1,
        sessionId: payload.sessionId || `${game.slug}-${Date.now()}`,
        outcome: "game_over",
      });
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isPlaying, isIframeRuntime, game.slug, persistSession]);

  const exitFullscreenIfActive = useCallback(() => {
    if (typeof document !== "undefined" && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    return () => exitFullscreenIfActive();
  }, [exitFullscreenIfActive]);

  const handleCloseGame = () => {
    exitFullscreenIfActive();
    setIsPlaying(false);
    setLifecycleState("idle");
  };

  const handleFullscreen = () => {
    const el = stageRef.current;
    if (!el || typeof document === "undefined") return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      el.requestFullscreen?.().catch(() => {});
    }
  };

  if (!game.embedAllowed || game.sourceType === "external_link") {
    return (
      <div className="border-2 border-ink bg-ink p-8 text-center shadow-manga">
        <a
          href={game.playUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center border-2 border-paper bg-crimson px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-paper hover:text-ink"
        >
          Buka di Situs Resmi
        </a>
      </div>
    );
  }

  return (
    <div
      ref={stageRef}
      data-game-stage
      className="overflow-hidden border-2 border-ink bg-ink text-paper shadow-manga-lg"
    >
      {/* Stage Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/15 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="inline-block h-2 w-2 bg-crimson" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-paper/80">
            {isPlaying ? LIFECYCLE_LABELS[lifecycleState] : "Panggung Permainan"}
          </span>
          {syncNotice && (
            <span role="status" className="font-mono text-[11px] text-crimson">
              &middot; {syncNotice}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isPlaying && capabilities.canRestart && (
            <button
              type="button"
              onClick={() => {
                setSyncNotice(null);
                setLifecycleState("playing");
                setInstanceKey((k) => k + 1);
              }}
              className="border-2 border-paper/30 px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper/85 transition-colors hover:border-paper hover:text-white"
            >
              Mulai Ulang
            </button>
          )}
          {isPlaying && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={handleCloseGame}
              className="border-2 border-paper/40 bg-white/10 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-crimson hover:bg-crimson"
            >
              Tutup Permainan
            </motion.button>
          )}
          {isPlaying && capabilities.supportsFullscreen && (
            <button
              type="button"
              onClick={handleFullscreen}
              className="border-2 border-paper/30 px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper/85 transition-colors hover:border-paper hover:text-white"
            >
              Layar Penuh
            </button>
          )}
          {isIframeRuntime && (
            <a
              href={game.playUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="border-2 border-paper/30 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper/85 transition-colors hover:border-paper hover:text-white"
            >
              Buka di Tab Baru
            </a>
          )}
        </div>
      </div>

      {/* Stage Body */}
      {!isPlaying ? (
        <div className="manga-halftone-dark relative flex min-h-[340px] flex-col items-center justify-center p-6 sm:min-h-[400px]">
          <div className="w-full max-w-md border-2 border-paper/20 opacity-95">
            <GameArtwork slug={game.slug} className="h-auto w-full" />
          </div>
          <div className="mt-6">
            <motion.button
              type="button"
              whileHover={{ x: -2, y: -2 }}
              whileTap={{ x: 1, y: 1, scale: 0.98 }}
              onClick={() => {
                setSyncNotice(null);
                setLifecycleState("playing");
                setInstanceKey((k) => k + 1);
                setIsPlaying(true);
              }}
              className="border-2 border-paper bg-crimson px-8 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white shadow-[4px_4px_0px_#F6F3EA] transition-colors hover:bg-paper hover:text-ink"
            >
              Mainkan
            </motion.button>
          </div>
        </div>
      ) : isIframeRuntime ? (
        <div className="w-full bg-ink">
          <iframe
            key={instanceKey}
            ref={iframeRef}
            src={game.playUrl}
            title={`Mainkan ${game.title}`}
            sandbox="allow-scripts allow-same-origin allow-top-navigation-by-user-activation"
            className="h-[540px] w-full border-0 bg-ink"
          />
        </div>
      ) : (
        <div key={instanceKey} className="w-full bg-ink">
          <GameRuntimeHost
            slug={game.slug}
            onSessionEnd={persistSession}
            onStateChange={setLifecycleState}
          />
        </div>
      )}
    </div>
  );
}
