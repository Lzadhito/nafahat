# Nafahat · Setoran Matn

PWA setoran bacaan matn Al-'Aqidah Al-Wasithiyyah, kartu koreksi, dan latihan harian. Rencana dan spesifikasi per fase ada di `openspec/changes/`. Halaman uji rekam fase 0 ada di `#/uji` setelah masuk.

Teknologi: Solid 2 + daisyUI 5 (Tailwind 4, Vite 8), Cloudflare Worker + D1 (paket gratis), Vitest, pnpm.

## Menjalankan di komputer

```sh
corepack enable          # sekali, supaya pnpm sesuai packageManager
pnpm install
pnpm wrangler d1 migrations apply nafahat-utama --local
pnpm wrangler d1 migrations apply nafahat-audio --local
```

Buat admin pertama (tautan pribadi dicetak; sidiknya masuk database lokal):

```sh
node scripts/buat-admin.mjs http://localhost:8787 "Nama Anda"   # jalankan perintah wrangler yang dicetak dengan --local
```

Lalu:

```sh
pnpm preview             # build + wrangler dev di http://localhost:8787
```

`pnpm dev` (Vite, http://localhost:5173) meneruskan `/api` ke `wrangler dev` di port 8787, jadi jalankan keduanya bila ingin hot reload.

## Menguji

```sh
pnpm test                          # uji unit (pencocokan, penyimpanan) + uji Worker (API, hak akses, putus sinyal)
pnpm build && pnpm test:e2e        # Chromium headless + mikrofon palsu melawan wrangler dev lokal
pnpm build && pnpm test:alur        # alur penuh di Chromium: admin → ustadz menugaskan → setor → koreksi ketuk kata → kartu → latihan
pnpm test:e2e -- --menit 10        # ditambah rekaman 10 menit cara A dan B (±12 menit)
```

Uji e2e menyiapkan database lokal dengan tiga orang contoh (sesi `sesi-dito`, `sesi-ustadz`, `sesi-lain`). Butuh `ffmpeg`/`ffprobe` dan Playwright (dipakai dari instalasi global bila tidak ada di proyek).

## Pencocokan ayat (gerbang fase 0 b)

```sh
pnpm cocokkan -- --kunci data/matn/kunci-uji-62-63.json
```

Mengambil hlm. cetak 62–63 dari turath.io (buku 22665, `?page=9` dan `?page=10`), memasangkan kata di dalam ﴿ ﴾ dengan Tanzil simple lewat rujukan surah:ayat, lalu menulis laporan berdampingan ke `laporan/`. Teks turath disimpan di `data/matn/cache/` dan laporan di `laporan/`; keduanya **tidak di-commit**. Opsi: `--buku`, `--halaman 9,10`, `--segarkan` (ambil ulang dari turath.io).

Aturan: lapis berharakat hanya diisi bila kata cocok persis (kunci ketat) dengan mushaf. "Cocok longgar" hanya usulan; "tidak cocok" dan bukan ayat dibiarkan kosong. Nama surah baru ditambahkan di `data/matn/nama-surah.json`.

## Memasang ke Cloudflare (workers.dev, gratis)

Butuh akun Cloudflare (paket gratis, tanpa kartu kredit).

```sh
pnpm wrangler login
pnpm wrangler d1 create nafahat-utama     # salin database_id ke wrangler.jsonc
pnpm wrangler d1 create nafahat-audio     # salin database_id ke wrangler.jsonc
pnpm wrangler d1 migrations apply nafahat-utama --remote
pnpm wrangler d1 migrations apply nafahat-audio --remote
pnpm run deploy                              # alamat: https://nafahat.<subdomain>.workers.dev
node scripts/buat-admin.mjs https://nafahat.<subdomain>.workers.dev "Nama Anda"
# jalankan perintah `wrangler d1 execute nafahat-utama --remote --command ...` yang dicetak
```

`buat-admin.mjs` mencetak tautan pribadi admin pertama (rahasia) dan SQL yang hanya memuat sidik SHA-256-nya. Orang lain ditambahkan dari layar Admin > Peserta; mencabut atau membuat ulang tautan di layar itu langsung mematikan akses lama.

Pemicu cron (`*/15 * * * *` di `wrangler.jsonc`) ikut terpasang saat `pnpm run deploy`: pengingat menurut jam lokal dan penghapusan audio berumur lebih dari 90 hari. Pesan pengingat muncul di layar Admin > Pesan (salin atau buka WhatsApp, lalu tandai terkirim); tidak ada layanan pengiriman otomatis. Web Push opsional dan belum dibuat, menunggu keputusan.

Rekaman uji bisa dihapus setelah laporan fase 0 selesai: `pnpm wrangler d1 execute nafahat-audio --remote --command "DELETE FROM potongan"` dan `pnpm wrangler d1 execute nafahat-utama --remote --command "DELETE FROM rekaman"`.

## Struktur

- `src/` halaman uji (Solid), `src/lib/rekam/` perekam A/B, penyimpanan IndexedDB, antrean unggah
- `src/lib/matn/` normalisasi, pembaca turath, penyejajaran, laporan
- `worker/` Worker API + migrasi D1 (`utama` untuk metadata, `audio` untuk potongan ≤512 KB)
- `data/quran/` sidik dan lisensi Tanzil, jumlah ayat per surah; `data/matn/` kunci uji dan nama surah
- `docs/fase0/hasil-uji.md` matriks uji HP asli

## Lisensi

GPL-3.0-atau-lebih-baru (`LICENSE`). Teks Al-Qur'an: Tanzil Quran Text (Simple) © Tanzil.net, CC BY 3.0, tanpa ubahan, https://tanzil.net (`data/quran/LICENSE-tanzil.txt`). Encoder MP3: lamejs (LGPL-3.0).
