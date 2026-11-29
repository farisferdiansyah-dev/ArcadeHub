import Link from "next/link";
import { listGames } from "@/services/games";
import { getLocalizedGameText } from "@/lib/gameGuides";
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
          className="inline-flex items-center font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-vermilion"
        >
          &larr; Kembali ke Beranda
        </Link>
      </div>

      <header className="space-y-3 border-b border-rule pb-8">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-vermilion">
          Atribusi &amp; Kepatuhan
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Kredit &amp; Lisensi Sumber Terbuka
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-muted">
          ArcadeHub menghormati hak cipta dan lisensi seluruh karya sumber terbuka yang ditampilkan di platform ini.
        </p>
      </header>

      {loadError && (
        <div role="alert" className="border border-vermilion/40 bg-white p-5 text-sm text-vermilion">
          {loadError}
        </div>
      )}

      <div className="divide-y divide-rule border-b border-rule">
        {games.map((game, idx) => {
          const localized = getLocalizedGameText(game.slug, game.title, game.description);
          return (
            <div
              key={game.id}
              className="grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:items-baseline"
            >
              <div className="font-mono text-xs text-muted sm:col-span-1">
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
                <p>{game.author}</p>
                <p className="mt-0.5 text-xs text-muted">
                  Didistribusikan sesuai lisensi {game.license}.
                </p>
              </div>
              <div className="sm:col-span-2 sm:text-right">
                <span className="inline-block border border-rule bg-white px-2.5 py-1 font-mono text-xs font-medium text-ink">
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
