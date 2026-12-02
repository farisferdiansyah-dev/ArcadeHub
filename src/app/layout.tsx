import type { Metadata } from "next";
import Link from "next/link";
import localFont from "next/font/local";
import { Navbar } from "@/components/Navbar";
import { AuthProvider } from "@/components/AuthProvider";
import { SmoothScrollProvider } from "@/components/SmoothScrollProvider";
import "./globals.css";

const spaceGrotesk = localFont({
  src: "../../public/fonts/space-grotesk-latin.woff2",
  weight: "300 700",
  style: "normal",
  variable: "--font-display",
  display: "swap",
});

const plusJakartaSans = localFont({
  src: "../../public/fonts/plus-jakarta-sans-latin.woff2",
  weight: "200 800",
  style: "normal",
  variable: "--font-sans",
  display: "swap",
});

const jetBrainsMono = localFont({
  src: "../../public/fonts/jetbrains-mono-latin.woff2",
  weight: "100 800",
  style: "normal",
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ArcadeHub — Platform Penemuan Game Web",
  description: "Temukan, cari, dan mainkan game web klasik terverifikasi secara instan.",
  icons: {
    icon: "/brand/arcadehub-logo.png",
    shortcut: "/brand/arcadehub-logo.png",
    apple: "/brand/arcadehub-logo.png",
  },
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
      <body className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased selection:bg-crimson/20 selection:text-ink">
        <AuthProvider>
          <SmoothScrollProvider>
            <Navbar />
            <div className="flex-1">{children}</div>
            <footer className="manga-halftone border-t-2 border-ink bg-paper py-10">
              <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs sm:flex-row sm:px-6 lg:px-8">
                <div className="flex items-center gap-3">
                  <span className="manga-kicker">VOL.01</span>
                  <p className="font-mono font-medium uppercase tracking-wider text-ink">
                    ArcadeHub &middot; Kurasi Game Web Terverifikasi
                  </p>
                </div>
                <Link
                  href="/lisensi"
                  className="border-2 border-ink bg-white px-3.5 py-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-ink shadow-manga-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 hover:bg-crimson hover:text-white"
                >
                  Kredit &amp; Lisensi Sumber Terbuka
                </Link>
              </div>
            </footer>
          </SmoothScrollProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
