import Link from "next/link";
import { ProgressionDashboard } from "@/components/ProgressionDashboard";
import { MangaWordReveal } from "@/components/MangaMotion";

export const dynamic = "force-dynamic";

export default function ProgresPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson hover:text-white"
        >
          &larr; Kembali ke Beranda
        </Link>
        <Link
          href="/peringkat"
          className="inline-flex items-center border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm hover:bg-crimson hover:text-white"
        >
          Papan Peringkat &rarr;
        </Link>
      </div>

      <header className="manga-panel manga-halftone space-y-3 p-6 sm:p-8">
        <span className="manga-kicker manga-kicker-red">PROGRES PEMAIN</span>
        <MangaWordReveal
          as="h1"
          text="Level, Misi & Pencapaian"
          className="font-display text-3xl font-bold tracking-tight text-ink sm:text-5xl"
        />
        <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Selesaikan misi harian dan mingguan, buka pencapaian, naikkan level pemain, dan klaim hadiah kosmetik eksklusif ArcadeHub.
        </p>
      </header>

      <ProgressionDashboard />
    </main>
  );
}

