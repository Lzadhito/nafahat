# Tasks

## 1. Rangka proyek

- [ ] 1.1 Buat rangka Vite + Solid 2 + Tailwind 4 + daisyUI 5 memakai pnpm (`packageManager` di package.json, `pnpm-lock.yaml` di-commit) dengan versi dikunci persis; verifikasi `pnpm build` sukses dan halaman kosong tampil di `pnpm dev`
- [ ] 1.2 Tambah Worker (static assets + API) dan konfigurasi `wrangler` dengan dua binding D1 (`utama`, `audio`); verifikasi `wrangler dev` menyajikan halaman dan `GET /api/sehat` menjawab 200
- [ ] 1.3 Pasang Vitest (unit) dan uji Worker lokal; verifikasi `pnpm test` jalan dengan satu uji contoh
- [ ] 1.4 Tulis `README.md` (cara menjalankan, memasang, menguji) dan `.gitignore` untuk audio, `.env`, `.wrangler/`; verifikasi perintah di README berjalan seperti tertulis

## 2. Rekam dan kirim (rekaman-bacaan)

- [ ] 2.1 Skema D1 `audio` (rekaman, potongan dengan nomor dan sidik) dan API unggah potongan idempoten + penutupan rekaman; verifikasi uji Worker: potongan ganda disimpan sekali, penutupan gagal bila potongan kurang atau sidik beda
- [ ] 2.2 API ambil audio dengan token di header; verifikasi uji Worker: tanpa token 401, token pihak lain 403, token berhak 200 dengan isi utuh
- [ ] 2.3 Penyimpanan bertahap di IndexedDB dan antrean unggah dengan kirim ulang; verifikasi uji unit dengan jaringan palsu yang putus di tengah: hasil di server sama persis dengan di HP
- [ ] 2.4 Perekam cara A (MediaRecorder, timeslice 5 detik) dengan jeda/lanjut, dengar ulang, rekam ulang; verifikasi di Chromium headless dengan mikrofon palsu, rekaman 10 menit utuh
- [ ] 2.5 Perekam cara B (AudioWorklet + encoder MP3 CBR 48 kbps mono) dengan fungsi yang sama; verifikasi di Chromium headless: berkas sah, durasi tepat, bisa digeser
- [ ] 2.6 Penanganan gangguan (layar terkunci, latar belakang, track berhenti) dan "lanjutkan dari bagian terakhir", plus wake lock dan pesan izin ditolak / browser WhatsApp; verifikasi di Chromium headless dengan simulasi `visibilitychange` dan muat ulang di tengah rekaman
- [ ] 2.7 Halaman uji: pilih cara A/B, rekam, kirim, daftar rekaman, putar (geser, kecepatan 0,75–1,5x), dan info perangkat (browser, cara buka, format); verifikasi alur penuh di Chromium headless pada layar 390px
- [ ] 2.8 Pasang ke `*.workers.dev` dengan dua token uji; verifikasi dari luar bahwa HTTPS jalan dan alamat audio tanpa token ditolak

## 3. Pencocokan ayat (pencocokan-ayat)

- [ ] 3.1 Simpan berkas Tanzil simple tanpa ubahan beserta pemberitahuan hak dan sidiknya, dan tetapkan format masukan matn per halaman untuk teks yang diambil dari turath.io (buku 22665), termasuk pembuangan kepala halaman dan penyambungan kutipan lintas halaman; verifikasi sidik tercatat di `data/` dan format terdokumentasi
- [ ] 3.2 Normalisasi NFC serta fungsi kunci ketat dan longgar; verifikasi uji unit: حَبَّةٍ dengan dua urutan shadda/fathah dianggap sama, tanda waqaf dan ۞ terbuang, الرَّحْمَٰنِ → الرحمن, varian hamzah hanya cocok di kunci longgar
- [ ] 3.3 Penyejajaran kutipan ﴿ ﴾ ke ayat rujukan (kutipan sebagian, lintas ayat); verifikasi uji unit dengan ayat yang dikutip sebagian dari tengah
- [ ] 3.4 Laporan berdampingan per halaman (HTML statis) dengan status cocok / cocok longgar / tidak cocok / kosong: bukan ayat, plus asal dan sidik sumber; verifikasi uji unit bahwa tidak ada kata berstatus selain "cocok" yang terisi
- [ ] 3.5 Jalankan pada hlm. 62–63 nomor 21–27 dari turath.io buku 22665 (`?page=9` dan `?page=10`); verifikasi gerbang (b): sembilan kata ayat kunci uji terisi sama dengan kunci, الحياة kosong

## 4. Uji HP asli dan laporan gerbang

- [ ] 4.1 Siapkan `docs/fase0/hasil-uji.md`: matriks iPhone/Android x Safari-Chrome / browser WhatsApp / ikon layar utama x cara A/B, dengan kolom rekam, kirim, putar silang, putus sinyal, gangguan telepon; verifikasi tabel siap diisi
- [ ] 4.2 Dito mengisi matriks dengan rekaman contoh 10 menit (bukan rekaman peserta); verifikasi semua sel gerbang (a) terisi
- [ ] 4.3 Tulis kesimpulan: cara rekam yang dipakai di fase 3, kombinasi yang gagal dan penanganannya, keputusan lanjut atau bahas ulang; verifikasi Dito menyetujui kesimpulan

## Workflow follow-up

- Arsipkan change ini setelah Dito menyetujui laporan gerbang fase 0.
