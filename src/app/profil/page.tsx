"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useAuth } from "@/components/AuthProvider";
import { AVATAR_PRESETS, PlayerAvatar } from "@/components/PlayerAvatar";
import { GameCard } from "@/components/GameCard";
import { PlayerIntelligenceSection } from "@/components/PlayerIntelligenceSection";
import { ProfileRankingSection } from "@/components/ProfileRankingSection";
import { MangaSection, MangaWordReveal } from "@/components/MangaMotion";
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
        <p role="status" className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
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
      {/* Manga Player Dossier Header */}
      <header className="manga-panel manga-halftone flex flex-wrap items-center justify-between gap-6 p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <div className="border-2 border-ink bg-white p-1 shadow-manga-sm">
            <PlayerAvatar avatarUrl={avatarUrl} size={64} />
          </div>
          <div>
            <span className="manga-kicker manga-kicker-red">PROFIL PEMAIN</span>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {profile?.displayName || displayName || "Pemain"}
            </h1>
            <p className="mt-0.5 font-mono text-xs font-medium text-muted">
              @{profile?.username || username || "pemain"} &middot; {user.email}
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={handleLogout}
          className="border-2 border-ink bg-white px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-colors hover:bg-crimson hover:text-white"
        >
          Keluar
        </motion.button>
      </header>

      {loadError && (
        <div role="alert" className="manga-panel-sm border-crimson p-4 text-sm font-medium text-crimson">
          {loadError}
        </div>
      )}

      {/* Status Kompetitif, Peringkat Global & Progres XP */}
      <ProfileRankingSection userId={user.id} />

      {/* Analisis Pemain & Rekomendasi Untukmu (C++20 WASM / TS Intelligence Engine) */}
      <PlayerIntelligenceSection
        history={history}
        favorites={favorites}
        catalog={catalog}
        dataLoading={dataLoading}
      />

      {/* Game History & Best Scores */}
      <MangaSection className="space-y-6 border-b-2 border-ink pb-12">
        <div>
          <span className="manga-kicker">AKTIVITAS &amp; REKOR PRIBADI</span>
          <MangaWordReveal
            as="h2"
            text="Skor Terbaik & Riwayat Bermain"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          />
        </div>

        {dataLoading ? (
          <p role="status" className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
            Memuat riwayat bermain...
          </p>
        ) : history.length === 0 ? (
          <div className="manga-panel-sm manga-halftone p-10 text-center">
            <p className="font-display text-base font-bold text-ink">
              Belum ada riwayat bermain
            </p>
            <p className="mt-1 text-sm text-muted">
              Selesaikan satu sesi permainan untuk mulai mencatat skor terbaik dan riwayat Anda.
            </p>
          </div>
        ) : (
          <div className="manga-panel divide-y-2 divide-ink/15">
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
                        className="font-display text-base font-bold text-ink hover:text-crimson"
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
                    <strong className="text-sm text-crimson">{item.bestScore}</strong>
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
      </MangaSection>

      {/* Edit Profile Form */}
      <MangaSection className="space-y-6 border-b-2 border-ink pb-12">
        <div>
          <span className="manga-kicker">PENGATURAN AKUN</span>
          <MangaWordReveal
            as="h2"
            text="Ubah Profil"
            className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          />
        </div>

        <form onSubmit={handleSaveProfile} className="manga-panel max-w-2xl space-y-6 p-6 sm:p-8">
          {saveMessage && (
            <div role="status" className="border-2 border-ink bg-paper px-4 py-3 text-sm font-medium text-ink">
              {saveMessage}
            </div>
          )}
          {saveError && (
            <div role="alert" className="border-2 border-crimson bg-paper px-4 py-3 text-sm font-medium text-crimson">
              {saveError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-display-name"
                className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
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
                className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-username"
                className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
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
                className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 font-mono text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Geometric Avatar Presets */}
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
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
                    className={`flex flex-col items-center gap-1.5 border-2 p-2 transition-all ${
                      selected
                        ? "border-crimson bg-white shadow-manga-red"
                        : "border-ink bg-paper hover:bg-white"
                    }`}
                  >
                    <PlayerAvatar avatarUrl={preset.id} size={44} />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
                      {preset.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            disabled={isSaving}
            className="border-2 border-ink bg-crimson px-6 py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark disabled:opacity-50"
          >
            {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
          </motion.button>
        </form>
      </MangaSection>

      {/* Saved Favorites Section */}
      <MangaSection className="space-y-6">
        <div className="flex items-end justify-between">
          <div>
            <span className="manga-kicker">KOLEKSI PRIBADI</span>
            <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Game Favorit Saya ({favorites.length})
            </h2>
          </div>
        </div>

        {dataLoading ? (
          <p role="status" className="font-mono text-xs font-semibold uppercase tracking-wider text-muted">
            Memuat favorit...
          </p>
        ) : favorites.length === 0 ? (
          <div className="manga-panel-sm manga-halftone p-10 text-center">
            <p className="font-display text-base font-bold text-ink">
              Belum ada game favorit
            </p>
            <p className="mt-1 text-sm text-muted">
              Simpan game pilihan Anda dari halaman detail agar mudah ditemukan kembali.
            </p>
            <Link
              href="/#catalog"
              className="mt-5 inline-block border-2 border-ink bg-crimson px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark"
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
      </MangaSection>
    </main>
  );
}
