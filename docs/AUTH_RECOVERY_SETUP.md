# Konfigurasi Supabase Auth — Password Recovery

Agar tautan email pemulihan kata sandi (`resetPasswordForEmail`) mengarahkan pengguna langsung ke `/reset-password` (bukan ke homepage `/`), pastikan konfigurasi berikut telah didaftarkan di **Supabase Dashboard → Authentication → URL Configuration**:

## Redirect URLs yang Wajib Didaftarkan

1. **Pengembangan Lokal:**
   - `http://localhost:3000/reset-password`
2. **Production ArcadeHub:**
   - `https://<domain-produksi-arcadehub>/reset-password`

> **Catatan:** Jangan menghapus Site URL utama, tetapi pastikan kedua URL `/reset-password` di atas ada di daftar **Additional Redirect URLs**. Tanpa entri ini, Supabase Auth akan menolak parameter `redirectTo` dan mengalihkan pengguna ke Site URL (homepage `/`).
