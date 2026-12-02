# Status pengerjaan (baca ini dulu di setiap sesi baru)

Acuan produk: `docs/rencana-produk.md`. Aturan kerja: `CLAUDE.md`.

## Keputusan pemilik (sudah pasti)
- Backend: Supabase (akses per baris di database). Dibuat dulu sebagai data dummy, Supabase dipasang belakangan.
- Pengingat: Web Push (notifikasi PWA). TIDAK pakai WhatsApp Business API, bot, atau library tidak resmi.
- Fase 0 (uji HP asli) ditunda sampai semua fase dibangun di data dummy.
- Buku: ABY Jilid 2A. Teks ABY tidak boleh masuk repo (hak cipta).

## Status per fase
| Fase | Status | Lokasi |
|---|---|---|
| 0 | Server & rekam dibuat, uji HP BELUM dilakukan (ditunda) | `fase0/` |
| 1 | Selesai di data dummy. Supabase belum dipasang | `fase1/` |
| 2 | Layar Hari ini dibuat (dummy) | `app/`, `fase1/repo-lokal.mjs` |
| 3 | Layar Ustadz + Admin dibuat (dummy) | `app/app.mjs` |
| 4 | Papan + aturan pulih dibuat (`papan.mjs`) | `fase1/papan.mjs` |
| 5 | Pengingat Web Push dibuat (dummy). Belum diuji di HP; kunci VAPID belum dibuat (jalankan `node fase5/buat-kunci.mjs`) | `fase5/`, `app/sw.js`, `app/manifest.webmanifest` |
| 6 | Simulasi 2 minggu (data buatan) memeriksa alur dan perhitungan ukuran. Uji sungguhan tetap butuh orang selama 2 minggu | `fase6/` |
| 7 | Selesai (dummy): jadwal tahap 2 + tema + target, rekam ta'bir, balas pasangan, koreksi | `app/app.mjs` |
| UI | Desain ulang tampilan (2 Des 2026): menu bawah Latihan / Kelas / Koreksi / Atur (= Hari ini / Papan / Ustadz / Admin di rencana), langkah bernomor di Latihan, tanpa onboarding. Sudah dicek di browser 390px (Latihan tahap 1 + ta'bir akhwat, Kelas, Koreksi, Atur, rekam-kirim-gabungan dengan mikrofon palsu). Belum di HP asli | `app/` |

Uji otomatis: `node --test fase1/test.mjs fase1/test-fitur.mjs` (17 lulus); pengingat: `node --test fase5/test.mjs` (4 lulus lagi, total 24 dengan fase6).
Uji browser (Chromium headless, mikrofon palsu, layar 390px) lulus untuk alur tahap 1 dan tahap 2; tangkapan layar di `output/demo/`. Belum diuji di HP asli (Fase 0).

## Cara menjalankan
- Uji: `node --test fase1/test.mjs fase1/test-fitur.mjs`
- Demo akses: `node fase1/demo.mjs`
- Aplikasi: dari root proyek, `python3 -m http.server 8000`, lalu buka `http://localhost:8000/app/`
- Tampilan: Tailwind + daisyUI (tema `emerald`, terang saja, ganti di `app/input.css`). Setelah mengubah markup di `app/app.mjs`: `npm install` lalu `npm run css` (atau `npm run css:watch`). `app/style.css` hasil build, ikut disimpan.

## Pertanyaan terbuka
- Fase 5: penjadwal produksi (cron tiap 5 menit) memilih setelah Supabase terpasang. Pilihan: pg_cron + Edge Function, GitHub Actions, atau Cloudflare Cron.
- Fase 5: iPhone hanya menerima push dari aplikasi yang ditambahkan ke Layar Utama, dan data aplikasi itu terpisah dari Safari. Bagaimana token tautan sampai ke aplikasi terpasang?
- Peran A/B: sekarang pasangan selalu berlawanan (id lebih besar dapat kebalikan), bergantian tiap hari. Setuju? Zona waktu berbeda masih memakai tanggal masing-masing.
- Tahap 2: akhwat hanya merekam ta'bir (pasangannya ustadz, tidak ada balasan). Setuju?
- Gabungan: putar per baris (butuh audio dipotong) atau per rekaman utuh (sekarang)?
- Pemetaan token tautan ke login Supabase (`fase1/README.md`).
- Penyimpanan dan aturan bucket audio.

## Cara melanjutkan di sesi baru
Satu fase per sesi. Mulai sesi dengan pesan:

> Baca `STATUS.md` dan `CLAUDE.md`. Kerjakan Fase <N> saja. Ikuti keputusan di STATUS.md.

Di akhir sesi, perbarui tabel status di file ini, lalu laporkan apa yang dibuat, cara mengujinya, dan pertanyaan produk yang muncul.
