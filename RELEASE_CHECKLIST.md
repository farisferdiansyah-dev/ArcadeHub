# ArcadeHub — Production Release Checklist

Checklist rilis resmi untuk deployment ArcadeHub ke lingkungan produksi. Semua langkah di bawah ini diverifikasi berdasarkan konfigurasi aktual repositori (Next.js 15, React 19, TypeScript, Supabase Cloud, C++20 WebAssembly).

---

## 1. Pre-Commit & Git Repository Hygiene

- [ ] Verifikasi file sensitif **tidak** ter-track oleh Git:
  ```powershell
  git status --short
  git check-ignore -v .env.local .env.rls.local
  ```
  Pastikan `.env.local` dan `.env.rls.local` keduanya cocok dengan `.gitignore` (`.env*.local`).
- [ ] Verifikasi tidak ada secret/token hardcoded di source code (`src/`, `public/`, `scripts/`, `supabase/`, `docs/`, `engine/`).
- [ ] Putuskan apakah direktori lokal `.agents/` (skill/rule agent) diikutsertakan atau ditambahkan ke `.gitignore` sebelum commit rilis.
- [ ] Daftar direktori & file yang **aman untuk di-commit**:
  - Konfigurasi & build: `.env.example`, `.gitignore`, `CMakeLists.txt`, `next-env.d.ts`, `next.config.mjs`, `package.json`, `package-lock.json`, `postcss.config.js`, `tailwind.config.ts`, `tsconfig.json`, `vitest.config.ts`
  - Dokumentasi: `README.md`, `RELEASE_CHECKLIST.md`, `docs/`
  - Kode aplikasi & tes: `src/`
  - Aset publik, 4 HTML5 games & WASM: `public/games/`, `public/wasm/arcade_engine.js`, `public/wasm/arcade_engine.wasm`
  - Engine C++20 & skrip build/verifikasi: `engine/CMakeLists.txt`, `engine/include/`, `engine/src/`, `engine/tests/`, `scripts/`
  - Database migrations & SQL tests: `supabase/migrations/` (`000001`–`000008`), `supabase/tests/`
- [ ] Jalankan seluruh Quality Gates sebelum commit:
  - `npx tsc --noEmit` (0 error)
  - `npm test` (62/62 Vitest + WASM parity PASS)
  - `.\engine\bin\engine_test.exe` (15/15 C++20 GoogleTest PASS)
  - `npm run build` (clean build PASS)
- [ ] Buat commit rilis dan tag (mis. `v1.0.0`) setelah persetujuan Project Lead.

---

## 2. Supabase Cloud Pre-Launch Checklist

- [ ] Pastikan seluruh 8 migration telah terpasang di Supabase Cloud:
  1. `20261124000001_create_core_schema.sql`
  2. `20261124000002_create_rls_policies.sql`
  3. `20261124000003_seed_initial_games.sql`
  4. `20261124000004_create_public_profiles_view.sql`
  5. `20261128000005_grant_table_permissions.sql`
  6. `20261128000006_add_best_score_to_history.sql`
  7. `20261129000007_harden_profiles_select_rls.sql`
  8. `20261129000008_atomic_record_game_session.sql`
- [ ] Konfigurasikan **Supabase Dashboard → Authentication → URL Configuration**:
  - **Site URL:** `https://<domain-produksi-arcadehub>`
  - **Additional Redirect URLs:**
    - `https://<domain-produksi-arcadehub>/reset-password`
    - `http://localhost:3000/reset-password` (jika pengembangan lokal masih aktif)
- [ ] **Pembersihan Akun Pengujian M3.5.1 (Manual oleh Project Lead):**
  - [ ] Buka **Supabase Dashboard → Authentication → Users**.
  - [ ] Hapus 3 akun pengujian RLS (`User A`, `User B`, `Admin` uji). Foreign key `ON DELETE CASCADE` akan otomatis membersihkan baris terkait di `public.profiles`, `public.favorites`, `public.game_history`, dan `public.game_session_events`.
  - [ ] Hapus file lokal `.env.rls.local` dari workstation setelah tidak diperlukan.

---

## 3. Hosting & Deployment Configuration

**Platform Paling Sesuai:** **Vercel** (dukungan native zero-config untuk Next.js 15 App Router, SSR `force-dynamic`, `next.config.mjs` `headers()`, `next/font/google`, dan CDN statis untuk `public/wasm/` serta `public/games/`).
*Alternatif:* Self-hosted Node.js `>=20.x` (`npm ci` → `npm run build` → `npm run start`).

### Konfigurasi Build
- **Framework Preset:** Next.js
- **Node.js Version:** `20.x` atau `22.x` (terverifikasi juga pada `24.x`)
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Output Directory:** `.next` (default Next.js)

### Environment Variables Produksi
Setel hanya variabel berikut pada platform hosting (jangan pernah mencetak atau menyalin nilai secret ke log/repo):

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | **Ya** | URL project Supabase Cloud produksi |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | **Ya** | Publishable / Anon key Supabase Cloud produksi |
| `SUPABASE_SERVICE_ROLE_KEY` | **Jangan disetel** | Tidak digunakan oleh aplikasi web/browser |
| `ARCADE_ENGINE_PATH` | **Tidak perlu** | Browser memuat C++20 WASM dari `/wasm/arcade_engine.{js,wasm}` dengan fallback TypeScript otomatis |

---

## 4. Post-Deployment Smoke Test

Setelah deployment aktif pada domain produksi (`https://<domain-produksi-arcadehub>`):

- [ ] **HTTP 200 & Security Headers** pada `/`, `/masuk`, `/daftar`, `/reset-password`, `/profil`, `/lisensi`, dan `/games/{2048,canvas-breakout,chromium-dino,retro-snake}`:
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: SAMEORIGIN`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`
- [ ] **Aset WASM:** `/wasm/arcade_engine.js` & `/wasm/arcade_engine.wasm` mengembalikan HTTP `200` dengan `Cache-Control: public, max-age=3600, stale-while-revalidate=86400`.
- [ ] **Gameplay & History:** Mainkan 1 sesi singkat saat login → skor & durasi tersimpan otomatis ke `game_history` via `record_game_session` RPC dan tampil di `/profil`.
- [ ] **C++20 WASM Intelligence:** Pada `/profil`, bagian **Analisis Pemain** menampilkan `Mesin: C++20 WebAssembly` beserta statistik aktual & **Rekomendasi Untukmu**.
- [ ] **Auth & Password Recovery:** Uji alur "Lupa kata sandi?" di `/masuk` → klik tautan email → diarahkan langsung ke `https://<domain-produksi-arcadehub>/reset-password` → perbarui kata sandi → login ulang di `/masuk`.
- [ ] **Responsive:** Cek tampilan cepat pada mobile (`390px`) dan desktop (`1440px`).

---

## 5. Prosedur Rollback

- **Aplikasi Frontend:** Gunakan fitur instant rollback ke deployment sebelumnya pada dashboard Vercel (atau checkout tag rilis sebelumnya pada server Node.js).
- **Database:** Seluruh migration `000001`–`000008` bersifat aditif & non-destruktif; jangan menjalankan `DROP TABLE` pada database produksi jika melakukan rollback frontend.
