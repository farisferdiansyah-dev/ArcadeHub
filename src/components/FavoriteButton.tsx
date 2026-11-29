"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { addFavorite, isGameFavorited, removeFavorite } from "@/services/favorites";

export function FavoriteButton({ gameId }: { gameId: string }) {
  const { user, isLoading: authLoading } = useAuth();
  const [favorited, setFavorited] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setFavorited(false);
      return;
    }
    let mounted = true;
    isGameFavorited(user.id, gameId)
      .then((res) => {
        if (mounted) setFavorited(res);
      })
      .catch(() => {
        // ignore initial read error until user interacts
      });
    return () => {
      mounted = false;
    };
  }, [user, gameId]);

  async function handleToggle() {
    setFeedback(null);
    setError(null);

    if (!user) {
      setShowLoginPrompt(true);
      return;
    }

    setIsBusy(true);
    try {
      if (favorited) {
        await removeFavorite(user.id, gameId);
        setFavorited(false);
        setFeedback("Dihapus dari favorit.");
      } else {
        await addFavorite(user.id, gameId);
        setFavorited(true);
        setFeedback("Disimpan ke favorit.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui favorit.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        disabled={authLoading || isBusy}
        onClick={handleToggle}
        className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-xs font-medium uppercase tracking-wider transition-colors disabled:opacity-50 ${
          favorited
            ? "border-vermilion bg-vermilion text-white hover:bg-ink hover:border-ink"
            : "border-rule bg-white text-ink hover:border-ink"
        }`}
      >
        <span>{favorited ? "★" : "☆"}</span>
        <span>
          {isBusy
            ? "Menyimpan..."
            : favorited
            ? "Tersimpan di Favorit"
            : "Simpan ke Favorit"}
        </span>
      </button>

      {showLoginPrompt && !user && (
        <p role="status" className="text-xs text-muted">
          Masuk untuk menyimpan favorit.{" "}
          <Link href="/masuk" className="font-medium text-vermilion underline hover:text-ink">
            Masuk sekarang &rarr;
          </Link>
        </p>
      )}

      {feedback && (
        <p role="status" className="text-xs text-muted">
          {feedback}
        </p>
      )}

      {error && (
        <p role="alert" className="text-xs text-vermilion">
          {error}
        </p>
      )}
    </div>
  );
}
