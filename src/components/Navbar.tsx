"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { useAuth } from "./AuthProvider";

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isLoading, signOut } = useAuth();

  async function handleLogout() {
    setMenuOpen(false);
    await signOut();
  }

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-paper/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-ink"
        >
          <Image
            src="/brand/arcadehub-logo.png"
            alt="Logo ArcadeHub"
            width={36}
            height={36}
            priority
            className="h-8 w-8 shrink-0 object-contain mix-blend-multiply transition-transform duration-150 group-hover:scale-105 sm:h-9 sm:w-9"
          />
          <span className="uppercase tracking-[0.08em]">ArcadeHub</span>
        </Link>

        {/* Desktop Navigation */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden items-center gap-6 text-sm font-semibold text-ink sm:flex"
        >
          <Link
            href="/"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-crimson hover:text-crimson"
          >
            Beranda
          </Link>
          <Link
            href="/#catalog"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-crimson hover:text-crimson"
          >
            Katalog Game
          </Link>
          <Link
            href="/peringkat"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-crimson hover:text-crimson"
          >
            Peringkat
          </Link>
          <Link
            href="/progres"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-crimson hover:text-crimson"
          >
            Progres
          </Link>
          <Link
            href="/lisensi"
            className="border-b-2 border-transparent py-1 transition-colors hover:border-crimson hover:text-crimson"
          >
            Lisensi
          </Link>

          <span className="h-5 w-0.5 bg-ink/25" aria-hidden="true" />

          {!isLoading && user ? (
            <div className="flex items-center gap-3">
              <Link
                href="/profil"
                className="border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-stone"
              >
                Profil
              </Link>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={handleLogout}
                className="border-2 border-ink bg-paper px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:bg-crimson hover:text-white"
              >
                Keluar
              </motion.button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/masuk"
                className="px-2 py-1 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:text-crimson"
              >
                Masuk
              </Link>
              <Link
                href="/daftar"
                className="border-2 border-ink bg-crimson px-4 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson-dark"
              >
                Daftar
              </Link>
            </div>
          )}
        </nav>

        {/* Compact Mobile Menu Toggle */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-label="Buka menu navigasi"
          className="inline-flex items-center gap-1.5 border-2 border-ink bg-white px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink shadow-manga-sm sm:hidden"
        >
          {menuOpen ? "Tutup" : "Menu"}
        </motion.button>
      </div>

      {/* Mobile Dropdown */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            key="mobile-nav"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            aria-label="Navigasi Mobile"
            className="border-t-2 border-ink bg-white px-4 py-3 sm:hidden"
          >
            <div className="flex flex-col divide-y divide-rule text-sm font-semibold text-ink">
              <Link
                href="/"
                onClick={() => setMenuOpen(false)}
                className="py-3 transition-colors hover:text-crimson"
              >
                Beranda
              </Link>
              <Link
                href="/#catalog"
                onClick={() => setMenuOpen(false)}
                className="py-3 transition-colors hover:text-crimson"
              >
                Katalog Game
              </Link>
              <Link
                href="/peringkat"
                onClick={() => setMenuOpen(false)}
                className="py-3 transition-colors hover:text-crimson"
              >
                Peringkat
              </Link>
              <Link
                href="/progres"
                onClick={() => setMenuOpen(false)}
                className="py-3 transition-colors hover:text-crimson"
              >
                Progres &amp; Misi
              </Link>
              <Link
                href="/lisensi"
                onClick={() => setMenuOpen(false)}
                className="py-3 transition-colors hover:text-crimson"
              >
                Lisensi
              </Link>

              {!isLoading && user ? (
                <>
                  <Link
                    href="/profil"
                    onClick={() => setMenuOpen(false)}
                    className="py-3 transition-colors hover:text-crimson"
                  >
                    Profil
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="py-3 text-left font-bold text-crimson"
                  >
                    Keluar
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/masuk"
                    onClick={() => setMenuOpen(false)}
                    className="py-3 transition-colors hover:text-crimson"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/daftar"
                    onClick={() => setMenuOpen(false)}
                    className="py-3 font-bold text-crimson"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
