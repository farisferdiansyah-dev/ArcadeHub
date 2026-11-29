"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";
import { AVATAR_PRESETS, PlayerAvatar } from "@/components/PlayerAvatar";
import { GameCard } from "@/components/GameCard";
import { PlayerIntelligenceSection } from "@/components/PlayerIntelligenceSection";
import { getMyProfile, updateMyProfile } from "@/services/profile";
import { getFavorites } from "@/services/favorites";
import { getPlayHistory } from "@/services/history";
import { listGames } from "@/services/games";
import { getLocalizedGameText } from "@/lib/gameGuides";
import { Game, GameHistory, Profile } from "@/types";

export default function ProfilPage() {
  const router = useRouter();
  const { user, isLoading: authLoading, signOut } = useAuth();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [favorites, setFavorites] = useState<Game[]>([]);
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [catalog, setCatalog] = useState<Game[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string>("preset:grid");
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/masuk");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    let mounted = true;
    setDataLoading(true);
    setLoadError(null);

    Promise.all([getMyProfile(), getFavorites(user.id), getPlayHistory(user.id), listGames()])
      .then(([prof, favs, hist, games]) => {
        if (!mounted) return;
        setProfile(prof);
        setFavorites(favs);
        setHistory(hist);
        setCatalog(games);
        const fallbackName =
          (user.user_metadata?.display_name as string | undefined) ||
          user.email?.split("@")[0] ||
          "pemain";
        setDisplayName(prof?.displayName || fallbackName);
        setUsername(prof?.username || fallbackName.toLowerCase().replace(/[^a-z0-9_-]/g, ""));
        setAvatarUrl(prof?.avatarUrl || "preset:grid");
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        setLoadError(err instanceof Error ? err.message : "Gagal memuat data profil.");
      })
      .finally(() => {
        if (mounted) setDataLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user]);

  if (authLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <p role="status" className="font-mono text-xs uppercase tracking-wider text-muted">
          Memuat sesi akun...
        </p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaveMessage(null);
    setSaveError(null);
    setIsSaving(true);
    try {
      const updated = await updateMyProfile({
        username,
        displayName,
        avatarUrl,
      });
      setProfile(updated);
      setSaveMessage("Profil berhasil diperbarui.");
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : "Gagal memperbarui profil.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleLogout() {
    await signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-6 border-b border-rule pb-8">
        <div className="flex items-center gap-4">
          <PlayerAvatar avatarUrl={avatarUrl} size={64} />
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-vermilion">
              Profil Pemain
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {profile?.displayName || displayName || "Pemain"}
            </h1>
            <p className="mt-0.5 font-mono text-xs text-muted">
              @{profile?.username || username || "pemain"} &middot; {user.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="border border-rule bg-white px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-vermilion hover:text-vermilion"
        >
          Keluar
        </button>
      </header>

      {loadError && (
        <div role="alert" className="border border-vermilion/40 bg-white p-4 text-sm text-vermilion">
          {loadError}
        </div>
      )}

      {/* Analisis Pemain & Rekomendasi Untukmu (C++20 WASM / TS Intelligence Engine) */}
      <PlayerIntelligenceSection
        history={history}
        favorites={favorites}
        catalog={catalog}
        dataLoading={dataLoading}
      />

      {/* Game History & Best Scores */}
      <section className="space-y-6 border-b border-rule pb-12">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
            Aktivitas &amp; Rekor Pribadi
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
            Skor Terbaik &amp; Riwayat Bermain
          </h2>
        </div>

        {dataLoading ? (
          <p role="status" className="font-mono text-xs uppercase tracking-wider text-muted">
            Memuat riwayat bermain...
          </p>
        ) : history.length === 0 ? (
          <div className="border border-rule bg-white p-10 text-center">
            <p className="font-display text-base font-bold text-ink">
              Belum ada riwayat bermain
            </p>
            <p className="mt-1 text-sm text-muted">
              Selesaikan satu sesi permainan untuk mulai mencatat skor terbaik dan riwayat Anda.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-rule border-y border-rule bg-white">
            {history.map((item) => {
              const title = item.game
                ? getLocalizedGameText(item.game.slug, item.game.title, item.game.description).title
                : item.gameId;
              const slug = item.game?.slug;
              return (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-12 sm:items-center"
                >
                  <div className="sm:col-span-5">
                    {slug ? (
                      <Link
                        href={`/games/${slug}`}
                        className="font-display text-base font-bold text-ink hover:text-vermilion"
                      >
                        {title}
                      </Link>
                    ) : (
                      <p className="font-display text-base font-bold text-ink">{title}</p>
                    )}
                    <p className="mt-0.5 font-mono text-xs text-muted">
                      {item.playCount} sesi &middot; {item.playedSeconds} detik
                    </p>
                  </div>
                  <div className="font-mono text-xs sm:col-span-4">
                    <span className="text-muted">Skor Terbaik: </span>
                    <strong className="text-sm text-vermilion">{item.bestScore}</strong>
                    <span className="ml-3 text-muted">Terakhir: {item.lastScore}</span>
                  </div>
                  <div className="font-mono text-xs text-muted sm:col-span-3 sm:text-right">
                    {new Date(item.lastPlayedAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Profile Form */}
      <section className="space-y-6 border-b border-rule pb-12">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
            Pengaturan Akun
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
            Ubah Profil
          </h2>
        </div>

        <form onSubmit={handleSaveProfile} className="max-w-2xl space-y-6">
          {saveMessage && (
            <div role="status" className="border border-ink bg-white px-4 py-3 text-sm text-ink">
              {saveMessage}
            </div>
          )}
          {saveError && (
            <div role="alert" className="border border-vermilion/40 bg-white px-4 py-3 text-sm text-vermilion">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block font-mono text-xs uppercase tracking-wider text-muted"
              >
                Nama Tampilan
              </label>
              <input
                id="profile-display-name"
                type="text"
                required
                minLength={2}
                maxLength={40}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 w-full border border-rule bg-white px-3.5 py-2.5 text-sm text-ink focus:border-vermilion focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-username"
                className="block font-mono text-xs uppercase tracking-wider text-muted"
              >
                Username
              </label>
              <input
                id="profile-username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1.5 w-full border border-rule bg-white px-3.5 py-2.5 font-mono text-sm text-ink focus:border-vermilion focus:outline-none"
              />
            </div>
          </div>

          {/* Geometric Avatar Presets */}
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-muted">
              Pilih Avatar Geometris
            </p>
            <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label="Pilih Avatar">
              {AVATAR_PRESETS.map((preset) => {
                const selected = avatarUrl === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setAvatarUrl(preset.id)}
                    className={`flex flex-col items-center gap-1.5 border p-2 transition-colors ${
                      selected
                        ? "border-vermilion bg-white"
                        : "border-rule bg-paper hover:border-ink"
                    }`}
                  >
                    <PlayerAvatar avatarUrl={preset.id} size={44} />
                    <span className="font-mono text-[10px] uppercase tracking-wider text-ink">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="bg-vermilion px-6 py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-ink disabled:opacity-50"
          >
            {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
          </button>
        </form>
      </section>

      {/* Saved Favorites Section */}
      <section className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.12em] text-muted">
              Koleksi Pribadi
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
              Game Favorit Saya ({favorites.length})
            </h2>
          </div>
        </div>

        {dataLoading ? (
          <p role="status" className="font-mono text-xs uppercase tracking-wider text-muted">
            Memuat favorit...
          </p>
        ) : favorites.length === 0 ? (
          <div className="border border-rule bg-white p-10 text-center">
            <p className="font-display text-base font-bold text-ink">
              Belum ada game favorit
            </p>
            <p className="mt-1 text-sm text-muted">
              Simpan game pilihan Anda dari halaman detail agar mudah ditemukan kembali.
            </p>
            <Link
              href="/#catalog"
              className="mt-5 inline-block bg-vermilion px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-ink"
            >
              Jelajahi Katalog Game
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {favorites.map((game, idx) => (
              <GameCard key={game.id} game={game} index={idx} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
