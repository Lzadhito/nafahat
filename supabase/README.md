# Fase 1 (data dummy)

Model data, aturan akses, tautan pribadi, dan zona waktu, dengan data buatan di memori. (Draf Supabase ini usang; digantikan D1 oleh `worker-d1-backend`.)

## Jalankan
```
npm test                # uji aturan akses dan repo
node scripts/demo.js    # lihat siapa bisa melihat apa
```

## Isi
- `src/lib/akses.js`: aturan murni (siapa boleh mendengar, hari lokal, nomor minggu).
- `src/lib/repo-lokal.js`: repo dummy. Semua method async dan memeriksa akses sebelum mengembalikan audio.
- `src/lib/seed.js`: data buatan (nama, token, teks). Tidak ada teks ABY di sini.
- `supabase/rls.sql`: draf skema dan kebijakan RLS. Belum dijalankan.

## Memasang Supabase nanti
1. Buat `src/lib/repo-supabase.js` yang mengekspor `buatRepo` dengan method yang sama persis dengan `src/lib/repo-lokal.js`, memakai supabase-js.
2. Ganti satu impor di `src/repo.js`. Tes `src/lib/repo.test.js` dijalankan ulang terhadap repo Supabase.
3. Jalankan `supabase/rls.sql` di proyek Supabase. Kebijakan di sana harus lolos tes yang sama.

## Belum diputuskan
- Keputusan pemilik: tautan dipetakan ke login lewat sesi anonim Supabase; server memetakan token ke orang (`auth.uid()`). Rancangan rinci dibuat saat repo Supabase dikerjakan.
- Penyimpanan audio dan aturan bucket-nya.
- Token di data dummy masih mentah; di Supabase harus disimpan sebagai hash.

## Seed produksi (sekali, database masih kosong)
Isi: 8 orang dari roster pribadi + `pengaturan` (jadwal kelas awal: Selasa 05:15 Asia/Jakarta; jam pengingat peserta 18:00 lokal).

1. Terapkan `supabase/rls.sql` ke proyek Supabase produksi (SQL editor, atau `psql "$DATABASE_URL_PRODUKSI" -f supabase/rls.sql`).
2. Buat `output/roster.json` (di luar git). Bentuk: daftar 8 objek `{ "nama", "peran": ["peserta"|"admin"|"ustadz"], "gender": "ikhwan"|"akhwat" (tanpa untuk ustadz), "zona": "Asia/Jakarta" }`. Tepat 1 admin (juga peserta), 1 ustadz (tanpa peran lain), 7 peserta.
3. Isi `.env` (git-ignored): `DATABASE_URL_PRODUKSI` (string koneksi Postgres Supabase) dan `APP_URL` (alamat aplikasi).
4. Jalankan `node --env-file=.env scripts/seed-produksi.js`. Salin 8 tautan yang tercetak ke pengelola kata sandi dan bagikan secara pribadi; hanya hash-nya yang tersimpan, jadi tautan hilang = admin menerbitkan ulang di Atur.
5. Skrip menolak jalan bila env/roster hilang atau tabel `orang` sudah berisi. Jangan dijalankan ulang setelah tautan dibagikan.
6. Masuk sebagai admin, Atur, dan sesuaikan jadwal kelas bila perlu. Ustadz memeriksa beberapa ayat (Koreksi) sebelum kuis hari pertama bisa dibuat.

Uji: `npx vitest run scripts/seed-produksi.test.js` (tanpa database). Percobaan pada Postgres sementara: `docker run -d -p 54399:5432 -e POSTGRES_PASSWORD=scratch public.ecr.aws/supabase/postgres:17.12.0.002`, terapkan `rls.sql`, lalu jalankan skrip dengan `?sslmode=disable` pada string koneksi.
