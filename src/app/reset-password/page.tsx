"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";

type RecoveryStatus = "verifying" | "ready" | "invalid" | "success";

function extractUrlParams(): {
  code: string | null;
  tokenHash: string | null;
  type: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  hasRecoveryHash: boolean;
} {
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith("#")
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hash = new URLSearchParams(rawHash);

  const type = search.get("type") || hash.get("type");
  const errorCode = search.get("error_code") || hash.get("error_code") || search.get("error") || hash.get("error");
  const errorDescription = search.get("error_description") || hash.get("error_description");

  return {
    code: search.get("code"),
    tokenHash: search.get("token_hash"),
    type,
    errorCode,
    errorDescription,
    hasRecoveryHash: hash.get("type") === "recovery" && Boolean(hash.get("access_token")),
  };
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<RecoveryStatus>("verifying");
  const [statusError, setStatusError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured()) {
      setStatus("invalid");
      setStatusError("Layanan autentikasi belum dikonfigurasi.");
      return;
    }

    const supabase = getSupabaseBrowserClient();
    const { code, tokenHash, type, errorCode, errorDescription, hasRecoveryHash } =
      extractUrlParams();

    // 1. Detect expired or invalid recovery link errors immediately
    if (errorCode) {
      const isExpired =
        errorCode.toLowerCase().includes("expired") ||
        (errorDescription || "").toLowerCase().includes("expired");
      setStatus("invalid");
      setStatusError(
        isExpired
          ? "Tautan pemulihan kata sandi sudah kedaluwarsa. Silakan minta tautan pemulihan baru."
          : "Tautan pemulihan kata sandi tidak valid. Silakan minta tautan baru dari halaman masuk."
      );
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      if (event === "PASSWORD_RECOVERY" && session) {
        setStatus("ready");
        setStatusError(null);
      }
    });

    async function verifyRecoverySession() {
      try {
        // 2. PKCE recovery callback (?code=...)
        if (code) {
          const { data: existing } = await supabase.auth.getSession();
          if (existing.session) {
            if (!mounted) return;
            window.history.replaceState({}, "", "/reset-password");
            setStatus("ready");
            return;
          }

          const { data, error } = await supabase.auth.exchangeCodeForSession(code);
          if (!mounted) return;
          if (error || !data.session) {
            setStatus("invalid");
            setStatusError(
              "Tautan pemulihan sudah kedaluwarsa atau telah digunakan. Silakan minta tautan baru."
            );
            return;
          }

          window.history.replaceState({}, "", "/reset-password");
          setStatus("ready");
          return;
        }

        // 3. Token-hash recovery callback (?token_hash=...&type=recovery)
        if (tokenHash && type === "recovery") {
          const { data, error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: "recovery",
          });
          if (!mounted) return;
          if (error || !data.session) {
            setStatus("invalid");
            setStatusError(
              "Tautan pemulihan sudah kedaluwarsa atau tidak valid. Silakan minta tautan baru."
            );
            return;
          }

          window.history.replaceState({}, "", "/reset-password");
          setStatus("ready");
          return;
        }

        // 4. Hash-fragment recovery callback (#access_token=...&type=recovery)
        if (hasRecoveryHash) {
          const { data } = await supabase.auth.getSession();
          if (!mounted) return;
          if (data.session) {
            window.history.replaceState({}, "", "/reset-password");
            setStatus("ready");
            return;
          }
        }

        // 5. No valid recovery parameters/session found — block access
        if (mounted) {
          setStatus((prev) => (prev === "ready" ? "ready" : "invalid"));
          setStatusError(
            "Sesi pemulihan kata sandi tidak valid atau tidak ditemukan. Gunakan tautan pemulihan dari email Anda."
          );
        }
      } catch {
        if (!mounted) return;
        setStatus("invalid");
        setStatusError("Gagal memverifikasi tautan pemulihan. Silakan minta tautan baru.");
      }
    }

    verifyRecoverySession();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (newPassword.length < 6) {
      setFormError("Kata sandi baru minimal terdiri dari 6 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setFormError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    setIsSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) {
        setFormError(error.message || "Gagal memperbarui kata sandi.");
        return;
      }

      // Sign out the temporary recovery session so user logs in cleanly with the new password
      await supabase.auth.signOut().catch(() => {});

      setStatus("success");
      setNewPassword("");
      setConfirmPassword("");
      router.replace("/masuk");
    } catch {
      setFormError("Terjadi kesalahan saat menyimpan kata sandi. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="border border-rule bg-white p-8">
        <p className="font-mono text-xs uppercase tracking-[0.12em] text-vermilion">
          Pemulihan Akun
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-ink">
          Atur Ulang Kata Sandi
        </h1>

        {status === "verifying" && (
          <div role="status" className="mt-6 border border-rule bg-paper p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-muted">
              Memverifikasi sesi pemulihan...
            </p>
          </div>
        )}

        {status === "invalid" && (
          <div className="mt-6 space-y-5">
            <div
              role="alert"
              className="border border-vermilion/40 bg-paper px-4 py-3 text-sm text-vermilion"
            >
              {statusError ||
                "Sesi pemulihan tidak valid. Silakan minta tautan pemulihan baru."}
            </div>
            <Link
              href="/masuk"
              className="inline-block w-full bg-vermilion py-3 text-center font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-ink"
            >
              Kembali ke Halaman Masuk
            </Link>
          </div>
        )}

        {status === "success" && (
          <div role="status" className="mt-6 space-y-4 border border-rule bg-paper p-5">
            <p className="font-display text-base font-bold text-ink">
              Kata Sandi Berhasil Diperbarui
            </p>
            <p className="text-sm leading-relaxed text-muted">
              Kata sandi baru Anda telah disimpan. Mengarahkan Anda ke halaman masuk...
            </p>
            <Link
              href="/masuk"
              className="inline-block bg-vermilion px-5 py-2.5 font-mono text-xs font-medium uppercase tracking-wider text-white transition-colors hover:bg-ink"
            >
              Masuk Sekarang
            </Link>
          </div>
        )}

        {status === "ready" && (
          <>
            <p className="mt-2 text-sm text-muted">
              Masukkan kata sandi baru untuk mengamankan kembali akun ArcadeHub Anda.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              {formError && (
                <div
                  role="alert"
                  className="border border-vermilion/40 bg-paper px-4 py-3 text-sm text-vermilion"
                >
                  {formError}
                </div>
              )}

              <div>
                <label
                  htmlFor="new-password"
                  className="block font-mono text-xs uppercase tracking-wider text-muted"
                >
                  Kata Sandi Baru
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="mt-1.5 w-full border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-password"
                  className="block font-mono text-xs uppercase tracking-wider text-muted"
                >
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="confirm-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="mt-1.5 w-full border border-rule bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-vermilion focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-vermilion py-3 font-mono text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:bg-ink disabled:opacity-50"
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Kata Sandi"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
