# Status pengerjaan (baca ini dulu di setiap sesi baru)

Acuan produk: `openspec/specs/`. Aturan kerja: `CLAUDE.md`.

## Keputusan pemilik (sudah pasti)
- Backend: satu Cloudflare Worker + database D1 di akun Cloudflare yang sama dengan situs (perubahan OpenSpec `worker-d1-backend`, belum dikerjakan). Worker satu-satunya jalur ke data; aturan akses ditegakkan di server dan identitas selalu diambil dari token, bukan dari klien. Audio disimpan sebagai BLOB di D1 (R2 tidak dipakai: butuh kartu dan tidak punya batas keras). Dibuat dulu sebagai data dummy, D1 dipasang belakangan. Model data lama (draf skema, `seed-produksi`, data dummy) harus dirombak untuk D1, bukan dibawa apa adanya.
- Pengingat: Web Push (notifikasi PWA). TIDAK pakai WhatsApp Business API, bot, atau library tidak resmi.
- Fase 0 (uji HP asli) ditunda sampai semua fase dibangun di data dummy.
- Isi pelajaran: Al-Qur'an kata demi kata (perubahan `quran-understanding`), bukan lagi buku ABY. Teks dan PDF buku tidak boleh masuk repo (hak cipta). Juz 29 dan 30 (surah 67-114) tidak dipakai (sudah dihafal). Hanya ayat yang sudah diperiksa ustadz yang masuk kuis atau tugas.
- Irama kelas: kelas nahwu Selasa 05:15 WIB (diatur admin) membuka pekan baru; kuis harian 5 soal otomatis (selesai = "sudah belajar", nilai privat, tanpa peringkat atau hitungan beruntun); satu rekaman bacaan tanpa harakat per pekan, anjuran Sabtu, ditutup saat kelas berikutnya.
- Hanya pilihan gratis. Lisensi GPLv3 (berkas `LICENSE`) supaya data Qur'an dan morfologi QAC (GPL) boleh masuk git; atribusi di `data/quran/LICENSE`. Arti per kata dari QuranicWords (GTAF); hanya arti awal, yang disunting ustadz. Nama dummy di `src/lib/seed.js` boleh publik (karangan).
- Tautan ke login: token dikirim di header tiap permintaan; Worker mencari orangnya dari hash token (D1 hanya menyimpan hash). Tanpa sesi anonim. Token juga disimpan di `localStorage` supaya kunjungan berikutnya tanpa tautan. Dikerjakan saat D1 dipasang.
- Tautan di iPhone: aplikasi terpasang meminta tautan ditempel sekali saat pertama dibuka.
- Penjadwal push: Cron Trigger Worker tiap 5 menit (gratis, batas 5 cron per akun). Pengirim push memakai Web Crypto karena pustaka `web-push` tidak bisa jalan di Worker. GitHub Actions tidak dipakai lagi.
- Audio: semua pengolahan di sisi klien, tanpa server. Rekam `audio/mp4` jika didukung; ffmpeg.wasm hanya jika uji HP Fase 0 menunjukkan perlu.
- Rekaman dihapus setelah 30 hari (menjaga D1 di bawah batas gratis 500 MB per database), lewat Cron Trigger harian. Barisnya (pekan, ayat, pemilik) dan teks koreksi dipertahankan. Dikerjakan saat D1 dipasang.
- Situs dan API pindah ke satu Worker di `*.workers.dev` (satu alamat, tanpa CORS); situs Netlify ditinggalkan. Tautan pribadi belum pernah dibagikan, jadi tidak ada yang perlu dikirim ulang.

## Status per fase
| Fase | Status | Lokasi |
|---|---|---|
| 0 | Server & rekam dibuat, uji HP BELUM dilakukan (ditunda) | `scripts/fase0/` |
| 1 | Selesai di data dummy. Backend D1 belum dipasang (rencana: `openspec/changes/worker-d1-backend/`) | `src/lib/` |
| 2 | Kuis harian di layar Latihan (dummy) | `src/layar/Latihan.jsx`, `src/lib/kuis.js` |
| 3 | Layar Koreksi (periksa ayat, pola, cari ayat, antrean rekaman mingguan) dan Atur (peserta, jadwal kelas) (dummy) | `src/layar/Koreksi.jsx`, `PeriksaAyat.jsx`, `CariAyat.jsx`, `PekanUstadz.jsx`, `Atur.jsx` |
| 4 | Papan: hanya sudah/belum belajar hari ini, urut nama | `repo.papan` di `src/lib/repo-lokal.js` |
| 5 | Pengingat Web Push harian dan mingguan (dummy), jam awal 18:00. Belum diuji di HP; kunci VAPID belum dibuat (`node scripts/buat-kunci.js`) | `server/pengingat.js`, `public/sw.js`, `src/layar/Pengingat.jsx` |
| 6 | Uji 2 minggu sungguhan belum dilakukan (simulasi lama dihapus bersama hiwar) | - |
| 7 | Rekaman mingguan dan koreksi (dummy) | `src/layar/TugasPekan.jsx`, `Perekam.jsx`, `Koreksi.jsx` |
| UI | Menu bawah sesuai peran (Koreksi / Latihan / Kelas / Atur), tombol "+ Materi minggu ini" di Koreksi. Dicek di browser 390px. Belum di HP asli | `src/App.jsx` |
| Qur'an | Perubahan `quran-understanding` kelompok 1-11 selesai (satu pekan penuh sudah dijalankan di browser 390px pada data dummy); tersisa pengarsipan setelah pemilik meninjau (hapus `openspec/specs/tabir/`, tulis ulang Purpose `daily-practice`). Data: `data/quran/surah/` (114 surah, QAC v0.4 + arti), `data/quran/pola/` (indeks pola, `npm run quran:data`); kode: `src/lib/tata-bahasa.js`, `quran.js`, `pekan.js`, `kuis.js`, `surah.js` (`dihindari`). Layar Sumber memuat atribusi | `openspec/changes/quran-understanding/` |

Uji otomatis: `npm test` (Vitest, 77 lulus: akses, repo, kuis, rekaman, pengingat, data Qur'an dan indeks pola, seed produksi). Uji Fase 0 terpisah: `node scripts/fase0/test.mjs` (butuh ffmpeg).
Uji browser (Chromium headless, mikrofon palsu, layar 390px) lulus per kelompok tugas `quran-understanding`. Belum diuji di HP asli (Fase 0).

## Stack dan cara menjalankan
- Vite + React, dirender sepenuhnya di browser (tanpa SSR). Dipasang sebagai berkas statis di Cloudflare (Workers static assets, `wrangler.jsonc`), data di D1 lewat Worker yang sama nanti. Alasan: gratis dengan batas keras (tidak ada tagihan kejutan) dan proyek akan open source. Ditolak: Fly.io (menagih setelah $5), Render (tidur, restart acak), Netlify (berhenti di 300 kredit).
- Batas paket gratis yang membentuk rancangan: 10 ms CPU dan 50 query D1 per permintaan, 2 MB per baris D1 (±4 menit audio 64 kbps), 500 MB per database, 5 cron per akun.
- Pasang: `npm install`. Jalankan: `npm run dev` lalu buka `http://localhost:5173/`. Bangun: `npm run build` (hasil di `dist/`, tidak disimpan di git). Coba hasil bangun: `npm run preview`.
- Uji: `npm test`. Demo akses: `node scripts/demo.js`. Data Qur'an: `npm run quran:data`. Kunci VAPID: `node scripts/buat-kunci.js`.
- Tampilan: Tailwind + daisyUI (tema `emerald`, terang saja, ganti di `src/index.css`). CSS dibuat oleh Vite; tidak ada langkah `npm run css` lagi.
- Pasang di Cloudflare: dashboard Workers, "Import a repository", build `npm run build`, deploy `npx wrangler deploy`. Alamat `*.workers.dev` memakai HTTPS, jadi bisa dipakai untuk uji mikrofon Fase 0 di HP.
- Tata letak: `src/` aplikasi dan aturan (`src/lib/`), `server/` pengiriman push, `scripts/` alat sekali pakai, `public/` service worker + manifest + ikon. Folder `supabase/` berisi draf skema lama yang sudah usang; diganti skema D1 oleh `worker-d1-backend` dan akan dihapus saat change itu dikerjakan.

## Pertanyaan terbuka
- Format audio tanpa ffmpeg di server: kalau iPhone tidak bisa memutar rekaman Android (atau sebaliknya), pilihan gratis: rekam sebagai `audio/mp4` jika didukung, atau ubah di browser dengan ffmpeg.wasm (±25 MB, dimuat saat pertama merekam). Uji HP Fase 0 yang memutuskan.
- D1 gratis: 500 MB per database dan 5 GB per akun; 7 rekaman per pekan (batas ±90 detik, ±0,7 MB) jauh di bawah batas. Daftar lengkap ada di proposal `worker-d1-backend`.
- Berapa ayat harus diperiksa sebelum kuis hari pertama siap? Bergantung panjang ayat (ayat pendek tidak cukup untuk lima soal). Perlu petunjuk "periksa N ayat lagi" untuk ustadz?
- Teks tanpa harakat masih memuat alif wasla (ٱ), bukan ا seperti di buku. Diganti?
- Rekaman yang dikirim menjelang kelas berikutnya hilang dari antrean ustadz begitu pekan berganti; perlu antrean menampilkan rekaman pekan lalu yang belum dikoreksi?
- Ayat rekaman yang dipilih ustadz belum wajib termasuk ayat pilihan pekan itu; hanya harus sudah diperiksa.
- Admin masih boleh mengubah jam pengingat peserta di Atur (spec hanya meminta peserta mengubah jamnya sendiri). Dipertahankan?
- Batas ukuran audio per rekaman di D1 (rancangan: ±1,9 MB) dan pesan yang dilihat pengguna saat terlampaui.

## Cara melanjutkan di sesi baru
Satu fase per sesi. Mulai sesi dengan pesan:

> Baca `STATUS.md` dan `CLAUDE.md`. Kerjakan Fase <N> saja. Ikuti keputusan di STATUS.md.

Di akhir sesi, perbarui tabel status di file ini, lalu laporkan apa yang dibuat, cara mengujinya, dan pertanyaan produk yang muncul.
