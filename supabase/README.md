# Fase 1 (data dummy)

Model data, aturan akses, tautan pribadi, zona waktu, dan input hiwar, dengan data buatan di memori.

## Jalankan
```
npm test                # uji aturan akses dan repo
node scripts/demo.js    # lihat siapa bisa melihat apa
```

## Isi
- `src/lib/akses.js`: aturan murni (siapa boleh mendengar, mitra mingguan, hari lokal, nomor minggu).
- `src/lib/repo-lokal.js`: repo dummy. Semua method async dan memeriksa akses sebelum mengembalikan audio.
- `src/lib/seed.js`: data buatan (nama, token, teks). Tidak ada teks ABY di sini.
- `supabase/rls.sql`: draf skema dan kebijakan RLS. Belum dijalankan.

## Memasang Supabase nanti
1. Buat `src/lib/repo-supabase.js` yang mengekspor `buatRepo` dengan method yang sama persis dengan `src/lib/repo-lokal.js`, memakai supabase-js.
2. Ganti satu impor di `src/repo.js`. Tes `src/lib/repo.test.js` dijalankan ulang terhadap repo Supabase.
3. Jalankan `supabase/rls.sql` di proyek Supabase. Kebijakan di sana harus lolos tes yang sama.

## Belum diputuskan
- Cara tautan token dipetakan ke login Supabase (`auth.uid()`). Pilihan: sesi anonim dengan pertukaran token, atau magic link. Perlu keputusan pemilik sebelum repo Supabase dibuat.
- Mitra mingguan dihitung dari daftar ikhwan, belum disimpan. Di Supabase tabel `mitra` harus diisi (oleh admin atau otomatis).
- Penyimpanan audio dan aturan bucket-nya.
- Token di data dummy masih mentah; di Supabase harus disimpan sebagai hash.
