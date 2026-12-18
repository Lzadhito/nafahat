# Design

## Keputusan

1. **Tautan hanya ditukar menjadi sesi.** Tautan berbentuk `https://host/#t=TOKEN` (fragmen tidak dikirim ke server). Server menyimpan sidik SHA-256 tautan dan sesi, bukan nilainya. Sesi disimpan di localStorage dan dikirim lewat header `Authorization`, bukan cookie, sehingga alamat file yang disalin tidak membawa kredensial (cookie atau query tidak diterima).
2. **Ikon layar utama bisa terpisah sesinya dari browser** (terutama iPhone). Karena itu ada kode masuk 8 karakter (alfabet tanpa huruf mirip, 40 bit), sekali pakai, 10 menit, dibuat dari sesi yang sudah masuk; kode baru membatalkan kode lama. Percobaan gagal dibatasi 10 per 10 menit per alamat.
3. **Pencabutan seketika.** Mencabut tautan, menonaktifkan orang, atau membuat ulang tautan menghapus semua sesi dan kode orang itu dalam satu batch.
4. **Peran = daftar.** `peserta,ustadz,admin` dalam satu kolom; satu orang boleh memegang beberapa. Harus selalu ada satu admin aktif.
5. **Aturan akses satu tempat.** `bolehBacaRekaman` memutuskan: pemilik, atau ustadz untuk rekaman setoran yang utuh. Peran admin saja tidak cukup. Fase 4 menambah aturan peserta untuk suara ustadz yang sudah terkirim.
6. **Zona waktu** disimpan per orang (IANA); `src/lib/waktu.js` menghitung tanggal/jam lokal dengan `Intl`, dipakai Worker dan layar.
7. **Admin pertama** dibuat lewat skrip yang mencetak SQL untuk `wrangler d1 execute`; tidak ada rahasia di repositori.

## Risiko

- Sesi tanpa masa berlaku: dicabut hanya oleh admin atau "keluar". Cukup untuk kelas 8 orang; bisa ditambah masa berlaku bila perlu.
- Tautan yang bocor bisa dipakai sampai dicabut; admin punya tombol cabut dan buat ulang.
