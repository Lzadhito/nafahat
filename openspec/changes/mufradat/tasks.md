# Tasks

- [x] 0a. Dito memilih sumber arti: Quran Foundation API (19 Des)
- [x] 0b. Dito menyetujui proposal (19 Des, "Allow")
- [x] 1. Klien Quran Foundation + QuranEnc di Worker dengan cache D1 (`worker/sumberQuran.js`); uji unit dengan respons tiruan
- [x] 2. Modul murni `src/lib/mufradat/` (jalur, kata, jadwal, pelajaran); uji unit
- [x] 3. Migrasi `0008_mufradat.sql` dan API `/api/mufradat/*` (surah, saya, profil, selesai idempoten); uji Worker
- [x] 4. Layar: tab Mufradat (jalan belajar, XP, istiqamah, murajaah), lembar pelajaran E1–E8, pilih surah/juz, pengaturan, sumber; `pnpm test:mufradat` (10 pemeriksaan, data uji)
- [x] 4b. Halaman "Kata yang kukenal"; satu tombol "Belajar" dengan kata lama disisipkan; jawaban benar sebelum jatuh tempo tidak menaikkan tingkat
- [ ] 5. Pasang kunci Quran Foundation (`wrangler secret put QF_CLIENT_ID` / `QF_CLIENT_SECRET`) dan periksa arti per kata asli untuk Al-Fatihah (butuh Dito)
- [ ] 6. Gerbang: Dito mencoba Al-Fatihah + satu surah Juz 30 di HP asli (butuh manusia)
- [ ] 7. Lanjutan (belum dibuat): cek cepat Al-Fatihah saat onboarding, laporan arti kurang tepat
- [x] 8. Kartu Kata (`src/komponen/KartuKata.jsx`, `GET /api/mufradat/kartu/:lokasi`): akar dan sampai 3 contoh di ayat lain; kata seakar dan contoh ayat ditanyakan di dalam pelajaran (soal E10, `GET /api/mufradat/bonus`). Indeks akar `worker/data/akar.js` dibuat oleh `scripts/buat-akar.mjs`
- [x] 9. Beda kata yang mirip di Kartu Kata dan soal E9 di akhir sesi (`src/lib/mufradat/mirip.js`, `src/komponen/KataMirip.jsx`, data `data/mufradat/pasangan.json`): 23 pasangan Juz 30 dengan kutipan Tafsir Al-Mukhtashar
- [x] 10. Kata gabungan dipelajari per bagian: imbuhan dan kata inti menjadi kartu tersendiri, soal E11 "Apa arti bagian yang ditandai?", susunan kata di Kartu Kata untuk semua surah (`src/lib/mufradat/urai.js`, `imbuhan.js`, `worker/urai.js`; data `worker/data/urai.js` dibuat oleh `scripts/buat-urai.mjs`). Berlaku di semua surah; arti 4.818 kata inti ada di `data/mufradat/inti.json`
- [ ] 11. Ustadz memeriksa arti kata inti (`data/mufradat/inti.json`) dan arti imbuhan (butuh manusia). Mengubah arti tidak memerlukan pembuatan ulang data dan tidak menghapus progres
- [x] 12. Pahami Surah untuk An-Naba' dan An-Nazi'at (`data/mufradat/pahami.json`, `src/lib/mufradat/pahami.js`, `src/komponen/PahamiSurah.jsx`, migrasi `0012_mufradat_pahami.sql`)
- [ ] 13. Ustadz memeriksa judul, soal, dan rangkuman Pahami Surah (butuh manusia)
