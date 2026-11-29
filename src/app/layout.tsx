import type { Metadata } from "next";
import Link from "next/link";
import { Space_Grotesk, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-sans",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ArcadeHub — Platform Penemuan Game Web",
  description: "Temukan, cari, dan mainkan game web klasik terverifikasi secara instan.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${spaceGrotesk.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased selection:bg-vermilion/15 selection:text-ink">
        <AuthProvider>
          <Navbar />
          <div className="flex-1">{children}</div>
          <footer className="border-t border-rule bg-paper py-8">
            <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-muted sm:flex-row sm:px-6 lg:px-8">
              <p className="font-mono uppercase tracking-wider">
                ArcadeHub &middot; Kurasi Game Web Terverifikasi
              </p>
              <Link
                href="/lisensi"
                className="underline decoration-rule underline-offset-4 transition-colors hover:text-ink hover:decoration-vermilion"
              >
                Kredit &amp; Lisensi Sumber Terbuka
              </Link>
            </div>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
