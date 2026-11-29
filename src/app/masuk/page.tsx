"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-rule bg-white p-8">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-vermilion">
          Akun Pemain
        </p>

        {mode === "login" ? (
          <>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              Masuk ke ArcadeHub
            </h1>
            <p className="mt-2 text-sm text-muted">
              Masuk untuk mengakses profil, favorit, dan riwayat permainan Anda.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="border border-vermilion/40 bg-paper px-4 py-3 text-sm text-vermilion"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="block font-mono text-xs uppercase tracking-wider text-muted"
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
                  className="mt-1.5 w-full border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="block font-mono text-xs uppercase tracking-wider text-muted"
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
                    className="font-mono text-[11px] text-muted underline decoration-rule underline-offset-4 transition-colors hover:text-vermilion hover:decoration-vermilion"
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
                  className="mt-1.5 w-full border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-vermilion py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-ink disabled:opacity-50"
              >
                {isSubmitting ? "Memproses..." : "Masuk"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
              Pulihkan Kata Sandi
            </h1>
            <p className="mt-2 text-sm text-muted">
              Masukkan email akun Anda. Kami akan mengirimkan tautan untuk mengatur ulang kata sandi.
            </p>

            {recoverySent ? (
              <div
                role="status"
                className="mt-6 space-y-4 border border-rule bg-paper p-5"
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
                  className="inline-block bg-vermilion px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-ink"
                >
                  Kembali ke Halaman Masuk
                </button>
              </div>
            ) : (
              <form onSubmit={handleRecoverySubmit} className="mt-6 space-y-5">
                {error && (
                  <div
                    role="alert"
                    className="border border-vermilion/40 bg-paper px-4 py-3 text-sm text-vermilion"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="recovery-email"
                    className="block font-mono text-xs uppercase tracking-wider text-muted"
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
                    className="mt-1.5 w-full border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-vermilion focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-vermilion py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-ink disabled:opacity-50"
                >
                  {isSubmitting ? "Mengirim..." : "Kirim Tautan Pemulihan"}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode("login");
                  }}
                  className="w-full border border-rule bg-white py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-ink transition-colors hover:border-ink"
                >
                  Kembali ke Masuk
                </button>
              </form>
            )}
          </>
        )}

        <p className="mt-6 border-t border-rule pt-5 text-center text-xs text-muted">
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-medium text-ink underline hover:text-vermilion">
            Daftar sekarang
          </Link>
        </p>
      </div>
    </main>
  );
}
