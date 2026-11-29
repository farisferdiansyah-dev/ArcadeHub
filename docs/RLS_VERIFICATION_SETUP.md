# Panduan Setup Akun Pengujian RLS (M3.5.1)

Dokumen ini menjelaskan prosedur aman untuk menyiapkan 3 akun pengujian terautentikasi (`User A`, `User B`, `Admin`) guna memverifikasi policy SELECT RLS pada `public.profiles` melalui `scripts/verify-rls-live.mjs`.

---

## 1. Membuat 3 Akun Pengujian di Supabase Auth

Buka **Supabase Dashboard → Authentication → Users → Add User → Create new user** (disarankan menggunakan project staging atau akun uji khusus yang akan dihapus setelah verifikasi selesai):

1. **User A (role `player` — default)**
   - Email: contoh `rls-user-a@domain-anda.test`
   - Password: buat kata sandi kuat khusus pengujian
   - Centang **Auto Confirm User** agar akun dapat langsung login tanpa verifikasi email.
2. **User B (role `player` — default)**
   - Email: contoh `rls-user-b@domain-anda.test`
   - Password: buat kata sandi kuat khusus pengujian
   - Centang **Auto Confirm User**.
3. **Admin (akan dipromosikan ke `admin` lewat database owner)**
   - Email: contoh `rls-admin@domain-anda.test`
   - Password: buat kata sandi kuat khusus pengujian
   - Centang **Auto Confirm User**.

Trigger `on_auth_user_created` akan otomatis membuat baris profil untuk ketiga akun di `public.profiles` dengan `role = 'player'`.

---

## 2. Menetapkan Role Admin Secara Aman (Melalui Database Owner)

**Jangan pernah** mencoba mengubah `role` melalui aplikasi frontend atau REST API client — jalur tersebut memang diblokir oleh trigger `trg_enforce_profile_role_integrity`.

Tetapkan role `admin` hanya melalui **Supabase Dashboard → SQL Editor** (yang berjalan sebagai database owner `postgres`):

```sql
-- Ganti <ADMIN_USER_UUID> dengan UUID akun Admin dari Authentication -> Users
UPDATE public.profiles
SET role = 'admin'
WHERE id = '<ADMIN_USER_UUID>';

-- Verifikasi hanya 1 baris yang berubah menjadi admin
SELECT id, username, role
FROM public.profiles
WHERE id = '<ADMIN_USER_UUID>';
```

---

## 3. Menyimpan Kredensial Lokal (Diabaikan oleh `.gitignore`)

File `.env.rls.local` sudah otomatis diabaikan oleh `.gitignore` melalui aturan `.env*.local` (bersama `.env.local`). **Jangan pernah** menaruh kredensial pengujian di `.env.example` atau melakukan commit ke Git.

Buat file `.env.rls.local` di root proyek:

```env
TEST_USER_A_EMAIL=rls-user-a@domain-anda.test
TEST_USER_A_PASSWORD=isi-password-user-a
TEST_USER_B_EMAIL=rls-user-b@domain-anda.test
TEST_USER_B_PASSWORD=isi-password-user-b
TEST_ADMIN_EMAIL=rls-admin@domain-anda.test
TEST_ADMIN_PASSWORD=isi-password-admin
```

---

## 4. Menjalankan Verifikasi Live

```powershell
node scripts/verify-rls-live.mjs
```

Perilaku skrip:
- **Fail-fast (`exit code 2`):** Jika salah satu dari 6 variabel akun uji belum diisi, skrip langsung berhenti tanpa membuat akun otomatis dan melaporkan seluruh 7 tes sebagai `BLOCKED`.
- **Read-only:** Hanya menjalankan `POST /auth/v1/token?grant_type=password` untuk memperoleh JWT asli dan `GET /rest/v1/...` untuk seluruh 7 pengujian (`TEST_1`–`TEST_7`).
- **Tanpa kebocoran rahasia:** Email, password, access token, refresh token, dan API key tidak pernah dicetak ke terminal.
- **Exit codes:** `0` = seluruh 7 tes `PASS`, `1` = ada tes `FAIL`, `2` = ada tes `BLOCKED`.

---

## 5. Pembersihan Setelah Verifikasi Selesai

1. Hapus file lokal `.env.rls.local`.
2. Hapus ketiga akun pengujian dari **Supabase Dashboard → Authentication → Users** (foreign key `ON DELETE CASCADE` akan otomatis membersihkan baris terkait di `public.profiles`).
