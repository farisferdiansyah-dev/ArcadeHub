"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";

export default function MasukPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [mode, setMode] = useState<"login" | "recovery">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recoverySent, setRecoverySent] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/profil");
    }
  }, [authLoading, user, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured()) {
      setError("Layanan autentikasi belum dikonfigurasi.");
      return;
    }
    setIsSubmitting(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        if (signInError.message.toLowerCase().includes("email not confirmed")) {
          setError("Email Anda belum diverifikasi. Periksa kotak masuk email Anda.");
        } else if (signInError.message.toLowerCase().includes("invalid login credentials")) {
          setError("Email atau kata sandi salah.");
        } else {
          setError(signInError.message);
        }
        return;
      }

      router.push("/profil");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan saat masuk. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRecoverySubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setRecoverySent(false);

    if (!isSupabaseConfigured()) {
      setError("Layanan autentikasi belum dikonfigurasi.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Masukkan alamat email yang terdaftar.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setRecoverySent(true);
    } catch {
      setError("Gagal mengirim email pemulihan kata sandi. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="manga-panel overflow-hidden">
        <div className="manga-halftone border-b-2 border-ink bg-paper px-8 py-5">
          <span className="manga-kicker manga-kicker-red">AKUN PEMAIN</span>
          {mode === "login" ? (
            <>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                Masuk ke ArcadeHub
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Masuk untuk mengakses profil, favorit, dan riwayat permainan Anda.
              </p>
            </>
          ) : (
            <>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                Pulihkan Kata Sandi
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.
              </p>
            </>
          )}
        </div>

        <div className="p-8">
          {mode === "login" ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="border-2 border-crimson bg-paper px-4 py-3 text-sm font-medium text-crimson"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@contoh.com"
                  className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setRecoverySent(false);
                      setMode("recovery");
                    }}
                    className="font-mono text-[11px] font-medium text-muted underline decoration-ink/30 underline-offset-4 transition-colors hover:text-crimson hover:decoration-crimson"
                  >
                    Lupa kata sandi?
                  </button>
                </div>
                <input
                  id="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={isSubmitting}
                className="w-full border-2 border-ink bg-crimson py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark disabled:opacity-50"
              >
                {isSubmitting ? "Memproses..." : "Masuk"}
              </motion.button>
            </form>
          ) : recoverySent ? (
            <div
              role="status"
              className="space-y-4 border-2 border-ink bg-paper p-5 shadow-manga-sm"
            >
              <p className="font-display text-base font-bold text-ink">
                Tautan Pemulihan Terkirim
              </p>
              <p className="text-sm leading-relaxed text-muted">
                Jika email tersebut terdaftar, tautan pengaturan ulang kata sandi telah dikirim.
                Periksa kotak masuk atau folder spam Anda.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRecoverySent(false);
                  setError(null);
                  setMode("login");
                }}
                className="inline-block border-2 border-ink bg-crimson px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark"
              >
                Kembali ke Halaman Masuk
              </button>
            </div>
          ) : (
            <form onSubmit={handleRecoverySubmit} className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="border-2 border-crimson bg-paper px-4 py-3 text-sm font-medium text-crimson"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="recovery-email"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Email Terdaftar
                </label>
                <input
                  id="recovery-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@contoh.com"
                  className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={isSubmitting}
                className="w-full border-2 border-ink bg-crimson py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark disabled:opacity-50"
              >
                {isSubmitting ? "Mengirim..." : "Kirim Tautan Pemulihan"}
              </motion.button>

              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("login");
                }}
                className="w-full border-2 border-ink bg-white py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-ink transition-colors hover:bg-stone"
              >
                Kembali ke Masuk
              </button>
            </form>
          )}

          <p className="mt-6 border-t-2 border-ink/15 pt-5 text-center text-xs text-muted">
            Belum punya akun?{" "}
            <Link href="/daftar" className="font-semibold text-ink underline hover:text-crimson">
              Daftar sekarang
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
