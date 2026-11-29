import Link from "next/link";
import { listGames } from "@/services/games";
import { getLocalizedGameText } from "@/lib/gameGuides";
import { MangaWordReveal } from "@/components/MangaMotion";
import { Game } from "@/types";

export const dynamic = "force-dynamic";

export default async function LisensiPage() {
  let games: Game[] = [];
  let loadError: string | null = null;

  try {
    games = await listGames();
  } catch (err: unknown) {
    loadError =
      err instanceof Error ? err.message : "Gagal memuat daftar lisensi.";
  }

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
        <span className="manga-kicker manga-kicker-red">ATRIBUSI &amp; KEPATUHAN</span>
        <MangaWordReveal
          as="h1"
          text="Kredit & Lisensi Sumber Terbuka"
          className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl"
        />
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          ArcadeHub menghormati hak cipta dan lisensi seluruh karya sumber terbuka yang ditampilkan di platform ini.
        </p>
      </header>

      {loadError && (
        <div role="alert" className="manga-panel-sm border-crimson p-5 text-sm font-medium text-crimson">
          {loadError}
        </div>
      )}

      <div className="manga-panel divide-y-2 divide-ink/15">
        {games.map((game, idx) => {
          const localized = getLocalizedGameText(game.slug, game.title, game.description);
          const licenseUrl =
            typeof game.metadata?.licenseUrl === "string" ? game.metadata.licenseUrl : null;
          return (
            <div
              key={game.id}
              className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-12 sm:items-baseline"
            >
              <div className="font-mono text-xs font-bold text-crimson sm:col-span-1">
                {String(idx + 1).padStart(2, "0")}
              </div>
              <div className="sm:col-span-5">
                <h2 className="font-display text-lg font-bold text-ink">
                  {localized.title}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-muted">
                  Judul Asli: {game.title}
                </p>
              </div>
              <div className="text-sm text-ink sm:col-span-4">
                <p className="font-medium">{game.author}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Didistribusikan sesuai lisensi {game.license}.
                </p>
                <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11px]">
                  {game.sourceCodeUrl && (
                    <a
                      href={game.sourceCodeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-crimson underline hover:text-ink"
                    >
                      Kode Sumber ↗
                    </a>
                  )}
                  {licenseUrl && (
                    <a
                      href={licenseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink underline hover:text-crimson"
                    >
                      Teks Lisensi ↗
                    </a>
                  )}
                </div>
              </div>
              <div className="sm:col-span-2 sm:text-right">
                <span className="inline-block border-2 border-ink bg-paper px-2.5 py-1 font-mono text-xs font-bold text-ink">
                  {game.license}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
