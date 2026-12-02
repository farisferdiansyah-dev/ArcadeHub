import Link from "next/link";
import { GlobalLeaderboardView } from "@/components/GlobalLeaderboardView";
import { MangaWordReveal } from "@/components/MangaMotion";

export const dynamic = "force-dynamic";

export default function PeringkatPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <Link
          href="/"
          className="inline-flex items-center border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson hover:text-white"
        >
          &larr; Kembali ke Beranda
        </Link>
      </div>

      <header className="manga-panel manga-halftone space-y-3 p-6 sm:p-8">
        <span className="manga-kicker manga-kicker-red">ARENA KOMPETITIF</span>
        <MangaWordReveal
          as="h1"
          text="Papan Peringkat Global"
          className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl"
        />
        <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Peringkat pemain terdaftar berdasarkan perolehan XP, total poin terbaik dari keempat game ArcadeHub, dan keaktifan sesi bermain.
        </p>
      </header>

      <GlobalLeaderboardView />
    </main>
  );
}

