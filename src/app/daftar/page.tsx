"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { useAuth } from "@/components/AuthProvider";

export default function DaftarPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace("/profil");
    }
  }, [authLoading, user, router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Kata sandi minimal terdiri dari 6 karakter.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setError("Layanan autentikasi belum dikonfigurasi.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            display_name: displayName.trim() || email.split("@")[0],
          },
        },
      });

      if (signUpError) {
        setError(signUpError.message);
        return;
      }

      if (data.session) {
        router.push("/profil");
        router.refresh();
      } else {
        setConfirmationSent(true);
      }
    } catch {
      setError("Terjadi kesalahan saat mendaftar. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="manga-panel overflow-hidden">
        <div className="manga-halftone border-b-2 border-ink bg-paper px-8 py-5">
          <span className="manga-kicker manga-kicker-red">PEMAIN BARU</span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Daftar Akun
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Buat akun untuk menyimpan favorit, riwayat bermain, dan skor terbaik Anda.
          </p>
        </div>

        <div className="p-8">
          {confirmationSent ? (
            <div className="space-y-4 border-2 border-ink bg-paper p-5 shadow-manga-sm">
              <p className="font-display text-base font-bold text-ink">
                Verifikasi Email Diperlukan
              </p>
              <p className="text-sm leading-relaxed text-muted">
                Pendaftaran berhasil. Silakan periksa kotak masuk email Anda untuk memverifikasi akun sebelum masuk.
              </p>
              <Link
                href="/masuk"
                className="inline-block border-2 border-ink bg-crimson px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark"
              >
                Ke Halaman Masuk
              </Link>
            </div>
          ) : (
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
                  htmlFor="displayName"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Nama Tampilan
                </label>
                <input
                  id="displayName"
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nama Anda"
                  className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
                />
              </div>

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
                <label
                  htmlFor="password"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-ink"
                >
                  Kata Sandi
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 w-full border-2 border-ink bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-crimson focus:bg-white focus:outline-none"
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                disabled={isSubmitting}
                className="w-full border-2 border-ink bg-crimson py-3 font-mono text-xs font-bold uppercase tracking-wider text-white shadow-manga-sm transition-colors hover:bg-crimson-dark disabled:opacity-50"
              >
                {isSubmitting ? "Memproses..." : "Daftar Sekarang"}
              </motion.button>
            </form>
          )}

          <p className="mt-6 border-t-2 border-ink/15 pt-5 text-center text-xs text-muted">
            Sudah punya akun?{" "}
            <Link href="/masuk" className="font-semibold text-ink underline hover:text-crimson">
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
