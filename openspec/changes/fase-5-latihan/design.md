# Design

- **Logika murni** di `src/lib/latihan.js` (aturan jarak, penyusunan sesi) agar diuji tanpa Worker dan dipakai bersama klien bila perlu.
- **Hari lokal**: tanggal jawaban dihitung dari waktu jawaban dan `zona` peserta; kuota harian dihitung dari riwayat berdasarkan tanggal lokal itu. Peserta di Korea dan di WIB diuji terpisah.
- **Idempotensi**: `latihan_riwayat.kunci` UNIQUE. Pengulangan dengan kunci sama mengembalikan hasil pertama.
- **Offline**: klien menyimpan jawaban di localStorage dan mengirim berkelompok (maks. 50). Server membatasi waktu asli ke rentang 7 hari terakhir dan tidak boleh di masa depan.
- **Privasi**: hanya peserta pemilik yang menjawab; ustadz mendapat hitungan saja. Admin tanpa peran peserta/ustadz tidak punya akses.
- **Ulangan bebas** hanya membaca; tidak ada jawaban yang dikirim.
