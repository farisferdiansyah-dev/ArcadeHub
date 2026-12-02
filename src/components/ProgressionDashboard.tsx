"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { PlayerLevelBadge, LevelProgressBar } from "@/components/PlayerLevelBadge";
import { PlayerTierBadge } from "@/components/PlayerTierBadge";
import {
  AchievementRarity,
  PlayerProgressionSnapshot,
  RewardSourceType,
  UserAchievementView,
} from "@/lib/progression";
import {
  claimProgressionRewardClient,
  fetchPlayerProgression,
} from "@/services/progression";

const RARITY_STYLES: Record<AchievementRarity, string> = {
  common: "border-ink bg-paper text-ink",
  rare: "border-ink bg-[#EFE7D6] text-ink",
  epic: "border-crimson bg-white text-crimson",
  legendary: "border-ink bg-crimson text-white",
};

const RARITY_LABELS: Record<AchievementRarity, string> = {
  common: "Umum",
  rare: "Langka",
  epic: "Epik",
  legendary: "Legendaris",
};

const CATEGORY_LABELS: Record<string, string> = {
  milestone: "Tonggak",
  skill: "Keahlian",
  explorer: "Eksplorasi",
  dedication: "Dedikasi",
  competitive: "Kompetitif",
};

export function ProgressionDashboard() {
  const { user, isLoading: authLoading } = useAuth();
  const [snapshot, setSnapshot] = useState<PlayerProgressionSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimingKey, setClaimingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [selectedAchievement, setSelectedAchievement] = useState<UserAchievementView | null>(null);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPlayerProgression();
      setSnapshot(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal memuat progres pemain.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) {
      load();
    }
  }, [authLoading, load]);

  async function handleClaim(sourceType: RewardSourceType, sourceId: string, periodKey?: string) {
    const key = `${sourceType}:${sourceId}:${periodKey || ""}`;
    setClaimingKey(key);
    setFeedback(null);
    try {
      const res = await claimProgressionRewardClient({ sourceType, sourceId, periodKey });
      setFeedback({ type: res.ok ? "ok" : "err", text: res.message });
      if (res.ok) {
        await load();
      }
    } catch {
      setFeedback({ type: "err", text: "Gagal menghubungi server untuk klaim hadiah." });
    } finally {
      setClaimingKey(null);
    }
  }

  if (authLoading || loading) {
    return (
      <div role="status" aria-label="Memuat progres" className="space-y-4">
        <div className="manga-panel p-6 animate-pulse space-y-3">
          <div className="h-6 w-48 bg-ink/15" />
          <div className="h-3 w-full bg-ink/10" />
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="manga-panel-sm p-5 animate-pulse space-y-2">
              <div className="h-4 w-36 bg-ink/15" />
              <div className="h-3 w-full bg-ink/10" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="manga-panel manga-halftone p-10 text-center">
        <p className="font-display text-xl font-bold text-ink">
          Masuk untuk Melacak Misi &amp; Pencapaian
        </p>
        <p className="mt-2 text-sm text-muted">
          Level pemain, misi harian, misi mingguan, dan koleksi pencapaian disimpan aman pada akun Anda.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link
            href="/masuk"
            className="border-2 border-ink bg-crimson px-5 py-2.5 font-mono text-xs font-bold uppercase text-white shadow-manga-sm hover:bg-crimson-dark"
          >
            Masuk Akun
          </Link>
          <Link
            href="/daftar"
            className="border-2 border-ink bg-white px-5 py-2.5 font-mono text-xs font-bold uppercase text-ink shadow-manga-sm hover:bg-stone"
          >
            Daftar Baru
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="manga-panel-sm border-crimson p-6 text-center">
        <p className="font-semibold text-crimson">{error}</p>
        <button
          type="button"
          onClick={load}
          className="mt-4 border-2 border-ink bg-crimson px-4 py-2 font-mono text-xs font-bold uppercase text-white"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  if (!snapshot) return null;

  const unlockedCount = snapshot.achievements.filter((a) => Boolean(a.unlockedAt)).length;

  return (
    <div className="space-y-10">
      {!snapshot.cloudAvailable && (
        <div
          role="status"
          className="border-2 border-ink/30 bg-paper px-4 py-3 font-mono text-xs text-muted"
        >
          <strong className="text-ink">Status Server Progres:</strong> Katalog misi dan pencapaian ditampilkan dalam mode pratinjau baca. Klaim hadiah aktif setelah migrasi Phase 2 dan kredensial server diaktifkan.
        </div>
      )}

      {feedback && (
        <div
          role={feedback.type === "err" ? "alert" : "status"}
          className={`border-2 px-4 py-3 font-mono text-xs font-semibold ${
            feedback.type === "err"
              ? "border-crimson bg-white text-crimson"
              : "border-ink bg-paper text-ink"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Level & XP Overview */}
      <section className="manga-panel manga-halftone space-y-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <PlayerLevelBadge level={snapshot.levelInfo.level} size="md" />
            <PlayerTierBadge tier={snapshot.tierId} size="md" />
          </div>
          <div className="flex flex-wrap gap-5 font-mono text-xs">
            <span>
              Pencapaian: <strong className="text-crimson">{unlockedCount}/{snapshot.achievements.length}</strong>
            </span>
            <span>
              Hadiah Diklaim: <strong className="text-ink">{snapshot.claimedRewards.length}</strong>
            </span>
          </div>
        </div>
        <LevelProgressBar totalXp={snapshot.totalXp} levelInfo={snapshot.levelInfo} />

        {snapshot.recentLevelEvents.length > 0 && (
          <div className="border-t-2 border-ink/15 pt-3 font-mono text-xs text-ink">
            <span className="font-bold text-crimson">NAIK LEVEL TERBARU:</span> Level{" "}
            {snapshot.recentLevelEvents[0].fromLevel} &rarr; Level{" "}
            {snapshot.recentLevelEvents[0].toLevel} (
            {snapshot.recentLevelEvents[0].totalXpAtEvent.toLocaleString("id-ID")} XP)
          </div>
        )}
      </section>

      {/* Daily Quests */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="manga-kicker manga-kicker-red">RESET HARIAN (UTC)</span>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
              Misi Harian
            </h2>
          </div>
          <span className="font-mono text-xs text-muted">
            Periode: <strong className="text-ink">{snapshot.dailyPeriodKey}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {snapshot.dailyQuests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.targetValue) * 100));
            const canClaim = Boolean(q.completedAt && !q.claimedAt);
            const busy = claimingKey === `daily_quest:${q.slug}:${q.periodKey}`;
            return (
              <div key={q.slug} className="manga-panel-sm flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-ink">{q.title}</h3>
                    <span className="border border-ink bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-crimson">
                      +{q.xpReward} XP
                    </span>
                  </div>
                  <p className="text-xs text-muted">{q.description}</p>
                  {q.requiresVerified && (
                    <p className="font-mono text-[10px] uppercase text-crimson">
                      Khusus Skor Terverifikasi Server
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between font-mono text-[11px] text-muted">
                    <span>Progres</span>
                    <strong className="text-ink">
                      {q.progress}/{q.targetValue}
                    </strong>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden border border-ink bg-paper">
                    <div className="h-full bg-crimson" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[10px] text-muted">
                      {q.rewardLabel || `+${q.xpReward} XP`}
                    </span>
                    {q.claimedAt ? (
                      <span className="font-mono text-[11px] font-bold uppercase text-ink">
                        Diklaim ✓
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleClaim("daily_quest", q.slug, q.periodKey)}
                        className="border-2 border-ink bg-crimson px-3 py-1 font-mono text-[11px] font-bold uppercase text-white hover:bg-crimson-dark disabled:opacity-50"
                      >
                        {busy ? "Mengklaim..." : "Klaim Hadiah"}
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] uppercase text-muted">
                        Berlangsung
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Weekly Quests */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="manga-kicker">RESET MINGGUAN (ISO UTC)</span>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
              Misi Mingguan
            </h2>
          </div>
          <span className="font-mono text-xs text-muted">
            Periode: <strong className="text-ink">{snapshot.weeklyPeriodKey}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {snapshot.weeklyQuests.map((q) => {
            const pct = Math.min(100, Math.round((q.progress / q.targetValue) * 100));
            const canClaim = Boolean(q.completedAt && !q.claimedAt);
            const busy = claimingKey === `weekly_quest:${q.slug}:${q.periodKey}`;
            return (
              <div key={q.slug} className="manga-panel-sm flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-ink">{q.title}</h3>
                    <span className="border border-ink bg-paper px-2 py-0.5 font-mono text-[10px] font-bold text-crimson">
                      +{q.xpReward} XP
                    </span>
                  </div>
                  <p className="text-xs text-muted">{q.description}</p>
                  {q.requiresVerified && (
                    <p className="font-mono text-[10px] uppercase text-crimson">
                      Khusus Skor Terverifikasi Server
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between font-mono text-[11px] text-muted">
                    <span>Progres</span>
                    <strong className="text-ink">
                      {q.progress}/{q.targetValue}
                    </strong>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden border border-ink bg-paper">
                    <div className="h-full bg-crimson" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[10px] text-muted">
                      {q.rewardLabel || `+${q.xpReward} XP`}
                    </span>
                    {q.claimedAt ? (
                      <span className="font-mono text-[11px] font-bold uppercase text-ink">
                        Diklaim ✓
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleClaim("weekly_quest", q.slug, q.periodKey)}
                        className="border-2 border-ink bg-crimson px-3 py-1 font-mono text-[11px] font-bold uppercase text-white hover:bg-crimson-dark disabled:opacity-50"
                      >
                        {busy ? "Mengklaim..." : "Klaim Hadiah"}
                      </button>
                    ) : (
                      <span className="font-mono text-[10px] uppercase text-muted">
                        Berlangsung
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Achievement Collection & Detail */}
      <section className="space-y-4">
        <div>
          <span className="manga-kicker manga-kicker-red">KOLEKSI PENCAPAIAN</span>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
            Pencapaian Pemain ({unlockedCount}/{snapshot.achievements.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.achievements.map((ach) => {
            const unlocked = Boolean(ach.unlockedAt);
            const canClaim = unlocked && !ach.claimedAt;
            const busy = claimingKey === `achievement:${ach.slug}:`;
            return (
              <div
                key={ach.slug}
                className={`manga-panel-sm flex flex-col justify-between gap-3 p-4 ${
                  unlocked ? "border-crimson bg-white" : "bg-paper/60"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${RARITY_STYLES[ach.rarity]}`}
                    >
                      {RARITY_LABELS[ach.rarity]}
                    </span>
                    <span className="font-mono text-[10px] uppercase text-muted">
                      {CATEGORY_LABELS[ach.category] || ach.category}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedAchievement(ach)}
                    className="text-left font-display text-base font-bold text-ink hover:text-crimson"
                  >
                    {ach.title}
                  </button>
                  <p className="text-xs text-muted">{ach.description}</p>
                </div>

                <div className="space-y-2 border-t border-ink/10 pt-2">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-muted">
                      {ach.progress}/{ach.targetValue}
                    </span>
                    <strong className="text-crimson">+{ach.xpReward} XP</strong>
                  </div>
                  {ach.claimedAt ? (
                    <span className="inline-block font-mono text-[11px] font-bold uppercase text-ink">
                      Terbuka &amp; Diklaim ✓
                    </span>
                  ) : canClaim ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClaim("achievement", ach.slug)}
                      className="w-full border-2 border-ink bg-crimson py-1.5 font-mono text-[11px] font-bold uppercase text-white hover:bg-crimson-dark disabled:opacity-50"
                    >
                      {busy ? "Mengklaim..." : "Klaim Hadiah"}
                    </button>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-muted">
                      {ach.requiresVerified ? "Terkunci (Butuh Skor Terverifikasi)" : "Terkunci"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Achievement Detail Drawer/Card */}
        {selectedAchievement && (
          <div
            role="dialog"
            aria-label={`Detail Pencapaian ${selectedAchievement.title}`}
            className="manga-panel border-crimson bg-white p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="manga-kicker manga-kicker-red">DETAIL PENCAPAIAN</span>
                <h3 className="mt-2 font-display text-xl font-bold text-ink">
                  {selectedAchievement.title}
                </h3>
                <p className="mt-1 text-sm text-muted">{selectedAchievement.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAchievement(null)}
                className="border-2 border-ink bg-paper px-3 py-1 font-mono text-xs font-bold uppercase text-ink hover:bg-crimson hover:text-white"
              >
                Tutup
              </button>
            </div>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-ink/15 pt-4 font-mono text-xs">
              <span>
                Kelangkaan: <strong>{RARITY_LABELS[selectedAchievement.rarity]}</strong>
              </span>
              <span>
                Hadiah: <strong className="text-crimson">{selectedAchievement.rewardLabel || `+${selectedAchievement.xpReward} XP`}</strong>
              </span>
              <span>
                Status:{" "}
                <strong>
                  {selectedAchievement.unlockedAt
                    ? `Terbuka pada ${new Date(selectedAchievement.unlockedAt).toLocaleDateString("id-ID")}`
                    : `Terkunci (${selectedAchievement.progress}/${selectedAchievement.targetValue})`}
                </strong>
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Reward Progression Panel (Level Rewards & Cosmetic History) */}
      <section className="space-y-4">
        <div>
          <span className="manga-kicker">HADIAH LEVEL &amp; KOSMETIK</span>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
            Jalur Hadiah Level
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {snapshot.levelRewards.map((lr) => {
            const busy = claimingKey === `level:${lr.sourceId}:`;
            return (
              <div key={lr.sourceId} className="manga-panel-sm flex flex-col justify-between gap-3 p-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <PlayerLevelBadge level={lr.level} />
                    <span className="font-mono text-[11px] font-bold text-crimson">
                      +{lr.xpReward} XP
                    </span>
                  </div>
                  <p className="font-display text-base font-bold text-ink">{lr.rewardLabel}</p>
                  <p className="font-mono text-[10px] uppercase text-muted">
                    Jenis: {lr.rewardType}
                  </p>
                </div>
                {lr.claimed ? (
                  <span className="font-mono text-[11px] font-bold uppercase text-ink">
                    Diklaim ✓
                  </span>
                ) : lr.eligible ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleClaim("level", lr.sourceId)}
                    className="w-full border-2 border-ink bg-crimson py-1.5 font-mono text-[11px] font-bold uppercase text-white hover:bg-crimson-dark disabled:opacity-50"
                  >
                    {busy ? "Mengklaim..." : "Klaim Hadiah Level"}
                  </button>
                ) : (
                  <span className="font-mono text-[10px] uppercase text-muted">
                    Terbuka di Level {lr.level}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

