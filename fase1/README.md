# Fase 1 (data dummy)

Model data, aturan akses, tautan pribadi, zona waktu, dan input hiwar, dengan data buatan di memori.

## Jalankan
```
node --test fase1/test.mjs   # uji aturan akses dan repo
node fase1/demo.mjs          # lihat siapa bisa melihat apa
```

## Isi
- `akses.mjs`: aturan murni (siapa boleh mendengar, pasangan mingguan, hari lokal, nomor minggu).
- `repo-lokal.mjs`: repo dummy. Semua method async dan memeriksa akses sebelum mengembalikan audio.
- `seed.mjs`: data buatan (nama, token, teks). Tidak ada teks ABY di sini.
- `supabase/rls.sql`: draf skema dan kebijakan RLS. Belum dijalankan.

## Memasang Supabase nanti
1. Buat `fase1/repo-supabase.mjs` yang mengekspor `buatRepo` dengan method yang sama persis dengan `repo-lokal.mjs`, memakai supabase-js.
2. Ganti satu impor di aplikasi. Tes `test.mjs` dijalankan ulang terhadap repo Supabase.
3. Jalankan `supabase/rls.sql` di proyek Supabase. Kebijakan di sana harus lolos tes yang sama.

## Belum diputuskan
- Cara tautan token dipetakan ke login Supabase (`auth.uid()`). Pilihan: sesi anonim dengan pertukaran token, atau magic link. Perlu keputusan pemilik sebelum repo Supabase dibuat.
- Pasangan mingguan dihitung dari daftar ikhwan, belum disimpan. Di Supabase tabel `pasangan` harus diisi (oleh admin atau otomatis).
- Penyimpanan audio dan aturan bucket-nya.
- Token di data dummy masih mentah; di Supabase harus disimpan sebagai hash.
