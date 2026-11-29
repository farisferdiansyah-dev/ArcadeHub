"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Game } from "@/types";
import { GameArtwork } from "./GameArtwork";
import { useAuth } from "./AuthProvider";
import { recordPlayHistory } from "@/services/history";

export function GamePlayer({ game }: { game: Game }) {
  const { user } = useAuth();
  const [isPlaying, setIsPlaying] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    if (!isPlaying) return;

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

      if (!user) return;

      const score = typeof payload.score === "number" ? payload.score : 0;
      const duration = typeof payload.durationSeconds === "number" ? payload.durationSeconds : 1;

      recordPlayHistory(user.id, game.id, duration, score, payload.sessionId)
        .then((saved) => {
          if (saved) {
            setSyncNotice(`Skor (${score}) & riwayat sesi tersimpan.`);
          }
        })
        .catch(() => {
          setSyncNotice("Gagal menyinkronkan skor ke cloud.");
        });
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [isPlaying, user, game.id, game.slug]);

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
      data-game-stage
      className="overflow-hidden border-2 border-ink bg-ink text-paper shadow-manga-lg"
    >
      {/* Stage Top Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-white/15 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="inline-block h-2 w-2 bg-crimson" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-paper/80">
            {isPlaying ? "Sedang Dimainkan" : "Panggung Permainan"}
          </span>
          {syncNotice && (
            <span role="status" className="font-mono text-[11px] text-crimson">
              &middot; {syncNotice}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {isPlaying && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setIsPlaying(false)}
              className="border-2 border-paper/40 bg-white/10 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-crimson hover:bg-crimson"
            >
              Tutup Permainan
            </motion.button>
          )}
          <a
            href={game.playUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="border-2 border-paper/30 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-paper/85 transition-colors hover:border-paper hover:text-white"
          >
            Buka di Tab Baru
          </a>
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
                setIsPlaying(true);
              }}
              className="border-2 border-paper bg-crimson px-8 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] text-white shadow-[4px_4px_0px_#F6F3EA] transition-colors hover:bg-paper hover:text-ink"
            >
              Mainkan
            </motion.button>
          </div>
        </div>
      ) : (
        <div className="w-full bg-ink">
          <iframe
            ref={iframeRef}
            src={game.playUrl}
            title={`Mainkan ${game.title}`}
            sandbox="allow-scripts allow-same-origin allow-top-navigation-by-user-activation"
            className="h-[540px] w-full border-0 bg-ink"
          />
        </div>
      )}
    </div>
  );
}
