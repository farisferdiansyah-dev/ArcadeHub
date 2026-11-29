import Link from "next/link";

export default function GameNotFound() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-28 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-crimson">
        404 — Game Tidak Ditemukan
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">
        Game ini tidak tersedia.
      </h1>
      <p className="mt-3 text-sm text-muted">
        Tautan game yang Anda buka tidak ditemukan atau belum dipublikasikan.
      </p>
      <Link
        href="/"
        className="mt-8 bg-crimson px-6 py-3 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-crimson-dark"
      >
        Kembali ke Katalog Game
      </Link>
    </main>
  );
}
