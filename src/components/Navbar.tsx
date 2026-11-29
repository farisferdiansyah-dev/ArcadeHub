"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "./AuthProvider";

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isLoading, signOut } = useAuth();

  async function handleLogout() {
    setMenuOpen(false);
    await signOut();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-paper">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2 font-display text-lg font-bold tracking-tight text-ink"
        >
          <span className="h-2.5 w-2.5 bg-vermilion transition-transform duration-150 group-hover:scale-110" />
          <span className="uppercase tracking-[0.06em]">ArcadeHub</span>
        </Link>

        {/* Desktop Navigation */}
        <nav aria-label="Navigasi Utama" className="hidden items-center gap-7 text-sm font-medium text-muted sm:flex">
          <Link
            href="/"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-vermilion hover:text-ink"
          >
            Beranda
          </Link>
          <Link
            href="/#catalog"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-vermilion hover:text-ink"
          >
            Katalog Game
          </Link>
          <Link
            href="/lisensi"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-vermilion hover:text-ink"
          >
            Lisensi
          </Link>

          <span className="h-4 w-px bg-rule" aria-hidden="true" />

          {!isLoading && user ? (
            <div className="flex items-center gap-4">
              <Link
                href="/profil"
                className="border-b-2 border-transparent py-1 text-ink transition-colors hover:border-vermilion"
              >
                Profil
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="border border-rule bg-white px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-vermilion hover:text-vermilion"
              >
                Keluar
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <Link
                href="/masuk"
                className="py-1 text-ink transition-colors hover:text-vermilion"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="bg-vermilion px-4 py-1.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-ink"
              >
                Daftar
              </Link>
            </div>
          )}
        </nav>

        {/* Compact Mobile Menu Toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Buka menu navigasi"
          className="inline-flex items-center gap-1.5 border border-rule bg-white px-3 py-1.5 font-mono text-xs font-medium uppercase tracking-wider text-ink sm:hidden"
        >
          {menuOpen ? "Tutup" : "Menu"}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <nav
          aria-label="Navigasi Mobile"
          className="border-t border-rule bg-white px-4 py-3 sm:hidden"
        >
          <div className="flex flex-col divide-y divide-rule text-sm font-medium text-ink">
            <Link
              href="/"
              onClick={() => setMenuOpen(false)}
              className="py-3 transition-colors hover:text-vermilion"
            >
              Beranda
            </Link>
            <Link
              href="/#catalog"
              onClick={() => setMenuOpen(false)}
              className="py-3 transition-colors hover:text-vermilion"
            >
              Katalog Game
            </Link>
            <Link
              href="/lisensi"
              onClick={() => setMenuOpen(false)}
              className="py-3 transition-colors hover:text-vermilion"
            >
              Lisensi
            </Link>

            {!isLoading && user ? (
              <>
                <Link
                  href="/profil"
                  onClick={() => setMenuOpen(false)}
                  className="py-3 transition-colors hover:text-vermilion"
                >
                  Profil
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="py-3 text-left text-vermilion"
                >
                  Keluar
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/masuk"
                  onClick={() => setMenuOpen(false)}
                  className="py-3 transition-colors hover:text-vermilion"
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  onClick={() => setMenuOpen(false)}
                  className="py-3 font-semibold text-vermilion"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
