# Status pengerjaan (baca ini dulu di setiap sesi baru)

Acuan produk: `openspec/specs/`. Aturan kerja: `CLAUDE.md`.

## Keputusan pemilik (sudah pasti)
- Backend: Supabase (akses per baris di database). Dibuat dulu sebagai data dummy, Supabase dipasang belakangan.
- Pengingat: Web Push (notifikasi PWA). TIDAK pakai WhatsApp Business API, bot, atau library tidak resmi.
- Fase 0 (uji HP asli) ditunda sampai semua fase dibangun di data dummy.
- Buku: ABY Jilid 2A. Teks ABY tidak boleh masuk repo (hak cipta).
- Ukuran potongan harian diatur admin (default 8 baris = 4 pasang). Catatan ustadz tampil keesokan harinya.
- Hanya pilihan gratis. Lisensi MIT (berkas `LICENSE`); nama dummy di `src/lib/seed.js` boleh publik (karangan).
- Tautan ke login Supabase: sesi anonim Supabase, server memetakan token ke orang. Dikerjakan saat Supabase dipasang.
- Tautan di iPhone: aplikasi terpasang meminta tautan ditempel sekali saat pertama dibuka.
- Penjadwal push: GitHub Actions tiap 5 menit (gratis selama repo publik; bisa telat beberapa menit).
- Audio: semua pengolahan di sisi klien, tanpa server. Rekam `audio/mp4` jika didukung; ffmpeg.wasm hanya jika uji HP Fase 0 menunjukkan perlu.
- Rekaman dihapus setelah 30 hari (menjaga penyimpanan Supabase di bawah 1 GB). Dikerjakan saat Supabase dipasang.

## Status per fase
| Fase | Status | Lokasi |
|---|---|---|
| 0 | Server & rekam dibuat, uji HP BELUM dilakukan (ditunda) | `scripts/fase0/` |
| 1 | Selesai di data dummy. Supabase belum dipasang | `src/lib/`, `supabase/` |
| 2 | Layar Hari ini dibuat (dummy) | `src/layar/Latihan.jsx`, `src/lib/repo-lokal.js` |
| 3 | Layar Ustadz + Admin dibuat (dummy). Ustadz: jadwal satu minggu, rekam model bacaan. Admin: tambah dan ubah peserta, atur ukuran potongan harian (default 8 baris = 4 pasang). Catatan ustadz tampil keesokan harinya (sesuai spec) | `src/layar/Koreksi.jsx`, `src/layar/Atur.jsx`, `src/lib/jadwal.js` |
| 4 | Papan + aturan pulih dibuat (`papan.js`) | `src/lib/papan.js` |
| 5 | Pengingat Web Push dibuat (dummy). Belum diuji di HP; kunci VAPID belum dibuat (jalankan `node scripts/buat-kunci.js`) | `server/pengingat.js`, `public/sw.js`, `public/manifest.webmanifest` |
| 6 | Simulasi 2 minggu (data buatan) memeriksa alur dan perhitungan ukuran. Uji sungguhan tetap butuh orang selama 2 minggu | `scripts/simulasi.js` |
| 7 | Selesai (dummy): jadwal tahap 2 + tema + target, rekam ta'bir, koreksi | `src/layar/Tabir.jsx`, `src/layar/Koreksi.jsx` |
| UI | Desain ulang tampilan (2 Des 2026): menu bawah Latihan / Kelas / Koreksi / Atur (= Hari ini / Papan / Ustadz / Admin di rencana), langkah bernomor di Latihan, tanpa onboarding. Sudah dicek di browser 390px (Latihan tahap 1 + ta'bir akhwat, Kelas, Koreksi, Atur, rekam-kirim-gabungan dengan mikrofon palsu). Belum di HP asli | `src/` |
| Pustaka | Pustaka hiwar ABY 2A dibuat (perubahan OpenSpec `aby-hiwar-library`, belum diarsipkan): 16 hiwar hasil ekstraksi, dimuat admin di Atur, diperiksa dan disunting ustadz di pratinjau sebelum dijadwalkan, sisi A/B untuk dialog banyak tokoh, "Lihat seluruh hiwar" untuk peserta. Belum diuji di HP asli | `src/layar/PratinjauHiwar.jsx`, `src/layar/Koreksi.jsx`, `src/lib/repo-lokal.js` |
| Qur'an | Perubahan `quran-understanding`, kelompok tugas 1 selesai (GPLv3, data Qur'an + morfologi QAC di `data/quran/`, `scripts/quran-data.js`, `src/lib/tata-bahasa.js`). Kelompok 2 selesai: hiwar, ta'bir, jadwal, ukuran potongan, model bacaan, dan rangkaian dihapus; layar Latihan sementara kosong ("kuis belum siap"). Kelompok 3 selesai (`bacaAyat`/`periksaAyat` di repo, `src/lib/arab.js`, layar Sumber). Kelompok 4 selesai (`src/lib/pekan.js`, jadwal kelas di Atur, "Kelas berikutnya" di Kelas). Kelompok 5 dst belum | `openspec/changes/quran-understanding/` |

Uji otomatis: `npm test` (Vitest, 41 lulus: akses/repo/papan/jadwal, pengingat, simulasi). Uji Fase 0 terpisah: `node scripts/fase0/test.mjs` (butuh ffmpeg).
Uji browser (Chromium headless, mikrofon palsu, layar 390px) lulus untuk alur tahap 1 dan tahap 2; tangkapan layar di `output/demo/`. Belum diuji di HP asli (Fase 0).

## Stack dan cara menjalankan
- Vite + React, dirender sepenuhnya di browser (tanpa SSR). Dipasang sebagai berkas statis di Cloudflare (Workers static assets, `wrangler.jsonc`), data di Supabase nanti. Alasan: gratis dengan batas keras (tidak ada tagihan kejutan) dan proyek akan open source. Ditolak: Fly.io (menagih setelah $5), Render (tidur, restart acak), Netlify (berhenti di 300 kredit).
- Pasang: `npm install`. Jalankan: `npm run dev` lalu buka `http://localhost:5173/`. Bangun: `npm run build` (hasil di `dist/`, tidak disimpan di git). Coba hasil bangun: `npm run preview`.
- Uji: `npm test`. Demo akses: `node scripts/demo.js`. Simulasi 2 minggu: `node scripts/simulasi.js`. Kunci VAPID: `node scripts/buat-kunci.js`.
- Tampilan: Tailwind + daisyUI (tema `emerald`, terang saja, ganti di `src/index.css`). CSS dibuat oleh Vite; tidak ada langkah `npm run css` lagi.
- Pasang di Cloudflare: dashboard Workers, "Import a repository", build `npm run build`, deploy `npx wrangler deploy`. Alamat `*.workers.dev` memakai HTTPS, jadi bisa dipakai untuk uji mikrofon Fase 0 di HP.
- Tata letak: `src/` aplikasi dan aturan (`src/lib/`), `server/` pengiriman push, `scripts/` alat sekali pakai, `public/` service worker + manifest + ikon, `supabase/` draf RLS.

## Pustaka hiwar ABY 2A
- **Berkas pustaka**: `output/hiwar-aby2a.json` (di luar git, bersama `output/hiwar-bagian/u1..u8.json` dan gambar halaman di `output/halaman/`). Isi: 16 hiwar (2 per unit, unit 1-8). Bentuk: `{ kode, hiwar: [{ unit, urutan, judul, halaman_buku, halaman_pdf, baris: [{ no, peran, teks, ragu? }], catatan? }] }`. Jaga salinannya di samping PDF; kalau hilang, ulangi ekstraksi dari PDF.
- **Cara membuatnya**: PDF tidak punya lapisan teks dan tidak ada OCR. Halaman dialog dirender dengan `pdftoppm -r 300` lalu dibaca dari gambar, satu agen per unit; baris yang harakatnya diragukan diberi `ragu`. 175 dari 228 baris diberi `ragu`, jadi harakat BELUM bisa dipercaya sampai ustadz memeriksa. Untuk buku lain, ulangi cara yang sama dan hasilkan berkas dengan bentuk di atas.
- **Cara memuat**: `npm run dev`, masuk sebagai admin, layar Atur, "Muat pustaka hiwar", pilih berkas itu. Hiwar yang sudah ada tidak ditimpa. Karena repo masih dummy di memori, pustaka hilang saat halaman dimuat ulang dan harus dimuat lagi (sampai Supabase dipasang; pemuatan lalu cukup sekali).
- **Muat otomatis (dev dan Netlify)**: `src/repo.js` memuat `output/hiwar-aby2a.json` sendiri bila berkasnya ada saat `npm run dev` atau `npm run build`, jadi daftar hiwar di Koreksi langsung berisi pustaka ABY setelah muat ulang. Situs Netlify (`belajarislamperlahan.netlify.app`) tidak terhubung ke git; dipasang dari laptop pemilik dengan `npx netlify deploy --build --prod`, sehingga berkas itu ikut ke `dist/` sebagai chunk `hiwar-aby2a-*.js`. Akibatnya teks ABY bisa dibaca siapa pun yang tahu alamat situs. Build dari git (tanpa `output/`) tetap jalan, hanya tanpa pustaka.
- **Alur ustadz**: Koreksi, Atur latihan berikutnya, pilih hiwar (dikelompokkan per unit, tampil halaman buku dan status) lalu periksa pratinjau, perbaiki teks/tokoh, dan Simpan jadwal. Hiwar ditandai "diperiksa" saat jadwal tahap 1 pertamanya disimpan. Suntingan baru tersimpan bersama jadwal.
- **Kunci struktur**: sebelum dijadwalkan, baris boleh ditambah, dihapus, dan dipindah. Sesudah dijadwalkan hanya teks, tokoh, dan sisi A/B yang boleh diubah (ditegakkan di `ubahHiwar`), supaya potongan harian dan model bacaan tetap menunjuk baris yang sama.
- **Dialog banyak tokoh**: dipraktikkan sebagai dua sisi A/B (tokoh bergantian menurut kemunculan pertama, bisa diubah ustadz). Satu peserta memerankan semua tokoh pada sisinya. Kalau potongan hari ini tidak punya baris dari sisinya, seluruh potongan menjadi bagiannya.
- **Hak cipta**: tidak ada teks buku di git. `dist/` berisi teks buku hanya bila dibangun di mesin yang punya `output/hiwar-aby2a.json` (lihat Muat otomatis). Aplikasi hanya menampilkan teks, tidak pernah gambar halaman.
- **Belum**: tidak ada aksi "baris ini sudah benar" untuk menghapus tanda ⚠ setelah diperbaiki; redup baris di luar potongan hari ini di "Lihat seluruh hiwar" masih lemah.

## Pertanyaan terbuka
- Format audio tanpa ffmpeg di server: kalau iPhone tidak bisa memutar rekaman Android (atau sebaliknya), pilihan gratis: rekam sebagai `audio/mp4` jika didukung, atau ubah di browser dengan ffmpeg.wasm (±25 MB, dimuat saat pertama merekam). Uji HP Fase 0 yang memutuskan.
- Supabase gratis: proyek berhenti sendiri setelah ±1 minggu tanpa aktivitas (kelas harian jadi aman); penyimpanan 1 GB (±5 MB per hari audio 64 kbps).
- Peran A/B: sekarang sama untuk semua peserta, bergantian tiap hari (tanpa mitra). Setuju? Zona waktu berbeda masih memakai tanggal masing-masing.
- Tanpa mitra: langkah "dengar gabungan" dihapus; peserta hanya merekam bagiannya sendiri. Apakah ini final? Spec di `openspec/specs/` sudah disesuaikan (tanpa pasangan).
- Penyimpanan dan aturan bucket audio.
- Pustaka hiwar: unit 4 hiwar 2 (`aby2a-u4-2`) berbentuk latihan perintah-lalu-ulang, bukan percakapan; apakah dihitung hiwar? Teks bacaan (bukan dialog) tidak diekstrak; perlukah? Keterangan panggung bertanda kurung (mis. "(بَعْدَ شَهْرٍ ...)") dibuang dari baris dan hanya ada di `catatan`; perlu ditampilkan? Unit 1 hanya punya 2 hiwar («زَيْنَب ومَرْيَم صَديقتان» ternyata prosa).

## Cara melanjutkan di sesi baru
Satu fase per sesi. Mulai sesi dengan pesan:

> Baca `STATUS.md` dan `CLAUDE.md`. Kerjakan Fase <N> saja. Ikuti keputusan di STATUS.md.

Di akhir sesi, perbarui tabel status di file ini, lalu laporkan apa yang dibuat, cara mengujinya, dan pertanyaan produk yang muncul.
