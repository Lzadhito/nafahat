# Design

## Context

Repositori kosong (lihat proposal.md). Pilihan teknologi sudah disetujui Dito pada 17 Des 2026: Solid 2 + daisyUI untuk tampilan; database dan domain diserahkan ke Claude. Batasan yang dibawa dari iterasi sebelumnya: hanya layanan gratis dengan batas keras dan tanpa kartu kredit, lisensi GPLv3, tidak meng-commit audio, PDF, atau rahasia.

Batas Cloudflare paket gratis yang membentuk rancangan (Des 2026): baris/BLOB D1 maksimal 2 MB, database maksimal 500 MB, 5 GB dan 10 database per akun, 50 query per permintaan Worker. Sejak 1 Sep 2026 query D1 ditolak bila batas baca/tulis harian terlampaui (bukan ditagih).

## Goals / Non-Goals

**Goals:**
- Membuktikan gerbang fase 0 dengan kode yang bisa dibawa ke fase 3 (modul rekam dan unggah) dan fase 2 (modul pencocokan), bukan kode buangan.
- Mengukur, bukan menebak: format mana yang lolos di setiap kombinasi perangkat dan cara buka.

**Non-Goals:**
- Akses pribadi, peran, dan tautan rahasia (F1). Fase 0 memakai dua token uji tetap.
- Tampilan akhir layar setor dan layar pemeriksaan admin. Fase 0 hanya halaman uji dan laporan.

## Decisions

### 1. Tampilan: Solid 2 + daisyUI 5 (Tailwind 4) di Vite
Keputusan Dito. `solid-js` 2.0.5 dan `@solidjs/web` 2.0.5 stabil. Plugin Vite untuk Solid 2 sudah stabil dengan nama baru `@solidjs/vite-plugin` 3.0.1 (Des 2026), dipakai bersama Vite 8. Uji Worker memakai `@cloudflare/vitest-plugin` (pengganti `@cloudflare/vitest-pool-workers`). Pengelola paket: pnpm (keputusan Dito), dengan `packageManager` di `package.json` dan `pnpm-lock.yaml` di-commit. Versi dikunci persis. Bila plugin bermasalah, pekerjaan berhenti dan Dito diberi tahu sebelum mengganti apa pun.

### 2. Server: satu Cloudflare Worker + D1 di `*.workers.dev`
Worker menyajikan berkas statis dan API dari satu alamat (tanpa CORS), HTTPS bawaan sehingga mikrofon bisa dipakai di HP. Dibanding Supabase: Supabase gratis menidurkan proyek setelah 7 hari tanpa aktivitas dan penyimpanannya 1 GB; D1 tidak tidur dan batasnya keras. R2 ditolak karena butuh kartu kredit.

### 3. Audio disimpan di D1 per potongan, di database terpisah
Rekaman diunggah dalam potongan sekitar 512 KB, satu baris per potongan, di database `audio` yang terpisah dari data utama. Alasan: (a) batas 2 MB per baris; (b) potongan kecil cocok untuk sinyal lemah dan kirim ulang; (c) data utama tidak ikut membengkak. Perkiraan: 7 rekaman x 10 menit x 48 kbps = ±25 MB per pekan, ±330 MB untuk 90 hari, di bawah 500 MB satu database. Bila kelas bertambah, database audio kedua bisa ditambahkan per periode.

Setiap potongan punya nomor urut dan sidik SHA-256. Server menyimpan dengan `INSERT OR IGNORE` pada (rekaman, nomor), sehingga potongan ganda aman. Rekaman dinyatakan utuh setelah klien mengirim daftar akhir (jumlah potongan, ukuran, sidik) dan server mencocokkannya.

### 4. Dua cara merekam diuji berdampingan
- **A. MediaRecorder bawaan browser.** Urutan pilihan: `audio/mp4` (AAC), lalu `audio/webm;codecs=opus`. Potongan diambil tiap 5 detik (`timeslice`) dan langsung masuk IndexedDB. Risiko yang diketahui: berkas WebM dari Chrome tidak membawa durasi sehingga sulit digeser, dan Safari mungkin tidak memutar WebM/Opus; rekaman yang terputus menghasilkan beberapa berkas terpisah.
- **B. PCM lewat AudioWorklet, dikodekan sendiri di browser ke MP3 CBR mono 48 kbps.** Bingkai MP3 berdiri sendiri, jadi potongan dan bagian setelah gangguan bisa disambung menjadi satu berkas yang sah. CBR membuat durasi dan penggeseran tepat di semua browser. Biayanya: encoder WASM/JS ±100–200 KB dan CPU HP.

Halaman uji punya pilihan A/B. Laporan fase 0 menentukan mana yang dipakai di fase 3. Dugaan awal: B lebih aman, tetapi itu yang diuji, bukan diasumsikan.

### 5. Penyajian audio tanpa alamat publik
Permintaan audio wajib membawa token di header `Authorization`. Klien mengambil audio dengan `fetch`, menjadikannya Blob, lalu memutarnya lewat object URL lokal. Alamat API yang disalin dan dibuka tanpa header ditolak 401/403. Alternatif tautan bertanda tangan berumur pendek disimpan bila Blob terlalu berat untuk rekaman panjang di HP lama.

### 6. Layar menyala dan gangguan
Screen Wake Lock API dipakai bila tersedia, dengan pesan bila tidak. Kejadian `visibilitychange`, berhentinya track mikrofon, dan error perekam dianggap sebagai gangguan: perekaman dihentikan dengan rapi, potongan yang ada disimpan, dan layar menawarkan "lanjutkan".

### 7. Teks mushaf: Tanzil "simple"
Tanzil simple memakai ejaan imla'i, berharakat lengkap dalam bentuk washl, dan tanda waqafnya berupa token terpisah. Data QAC dari iterasi lama memakai rasm Utsmani (ٱ, alif kecil), sehingga tidak dipakai untuk pencocokan. Sumber: paket npm `ar.tanzil.quran-simple.txt` 1.0.0 (berisi Tanzil Simple 1.0.2, CC BY 3.0). Berkas disimpan tanpa ubahan beserta pemberitahuan haknya. Indeks turunan dibuat oleh skrip, dan atribusi + tautan ke tanzil.net ditampilkan di aplikasi. Bila Dito mengunduh versi terbaru langsung dari tanzil.net, sidiknya dibandingkan dan versi itu yang dipakai.

Pemeriksaan awal pada berkas ini: ayat Al-An'am 59 memuat مَفَاتِحُ، الْبَرِّ، مِنْ، حَبَّةٍ، رَطْبٍ، يَابِسٍ persis seperti kunci uji. Ini bukan bukti gerbang (matn belum ada), hanya tanda sumbernya cocok.

### 8. Kunci pembanding dan penyejajaran
- **Normalisasi Unicode:** semua teks dinormalisasi NFC sebelum dibandingkan atau disimpan. Urutan shadda dan harakat berbeda antarsumber (mis. حَبَّةٍ ditulis fathah-lalu-shadda di satu sumber dan shadda-lalu-fathah di sumber lain), sehingga tanpa NFC kata yang sama terlihat berbeda.
- **Kunci ketat:** hapus harakat (U+064B–U+0652), alif kecil (U+0670), tatweel (U+0640), dan tanda Qur'ani (U+06D6–U+06ED). Token yang kosong setelah itu (tanda waqaf, ۞) dibuang. Hanya kecocokan kunci ketat yang mengisi lapis berharakat.
- **Kunci longgar:** kunci ketat ditambah penyamaan أ/إ/آ/ٱ → ا, ى → ي, ة → ه. Kecocokan longgar hanya menjadi usulan yang ditandai.
- **Batas kutipan:** bagian ayat dalam satu nomor dibatasi oleh kurung ﴿ ﴾ seperti di teks turath. Rujukan surah:ayat diberikan manusia per kutipan. Kata dalam kurung disejajarkan ke ayat rujukan dengan mencari jendela bersambung yang paling banyak cocok (kunci ketat, lalu longgar). Kata yang tidak sejajar ditandai.
- **Masukan matn:** diambil dari turath.io buku 22665. Halaman cetak 62 dan 63 ada di `?page=9` dan `?page=10`: nomor halaman cetak berbeda dari nomor halaman web, jadi pemetaannya disimpan. Kepala halaman, daftar isi, dan nomor halaman yang ikut terbawa saat mengambil teks harus dibuang, terutama bila satu kutipan ayat terpotong di pergantian halaman (Al-An'am 59 di hlm. 62–63).

### 9. Temuan dari teks turath (17 Des 2026)
- **Edisi ini sudah berharakat lengkap**, termasuk kalimat penulis. Judul subbab (mis. [صفة الحياة]) tidak berharakat. Artinya lapis gundul bisa dibuat secara pasti dengan menghapus harakat, dan harakat untuk teks bukan ayat sudah tersedia dari edisi yang sama. Apakah harakat itu boleh dipakai adalah keputusan ustadz (rencana bagian 11), jadi di fase 0 hanya dicatat dan tidak dipakai.
- **Ayat di turath memakai ejaan campuran**, misalnya مِن tanpa sukun, إلَّا tanpa kasrah, dan السَّمَوَاتِ. Karena itu harakat ayat tetap diambil dari Tanzil.
- **Uji awal hlm. 62–63** dengan aturan di atas: semua kata ayat di nomor 21–27 cocok ketat dengan Tanzil, kecuali satu. Sembilan kata kunci uji (setelah NFC) sama dengan bentuk Tanzil.
- **Rujukan nomor 23 tertulis [التحريم: ٣]**, tetapi الْعَلِيمُ الْحَكِيمُ ada di At-Tahrim ayat 2; ayat 3 berakhir الْعَلِيمُ الْخَبِيرُ. Alat menandainya "tidak cocok" sesuai spec. Rujukan yang benar diputuskan manusia, bukan alat.

### 10. Temuan saat membangun (17 Des 2026)
- **Browser di dalam WhatsApp tidak bisa dikenali dengan pasti** dari user agent (iOS memakai SFSafariViewController, Android memakai Custom Tabs). Halaman uji menebak dan penguji memilih "Dibuka dari" sendiri; petunjuk pindah browser muncul bila mikrofon tidak tersedia atau ditolak.
- **Muat ulang di tengah perekaman, cara A (Chromium, `audio/mp4`):** bagian yang sedang direkam nyaris hilang seluruhnya (8 detik terekam, 0,1 detik tersimpan), karena MediaRecorder MP4 baru mengeluarkan data yang bisa diputar saat berhenti. Cara B kehilangan paling banyak satu segmen (≤5 detik). Perlu dikonfirmasi di HP asli.
- **Cara A menghasilkan beberapa berkas** setelah gangguan; pemutar memutarnya berurutan. Cara B selalu satu berkas MP3.
- **Rujukan surah** di tanda ayat turath (mis. `[الأنعام: ٥٩]`) dipetakan ke nomor lewat `data/matn/nama-surah.json`. Nomor yang salah terlihat sebagai kata "tidak cocok", tidak pernah terisi diam-diam.
- **Hasil gerbang (b):** semua 13 kata kunci uji lolos (12 kata ayat terisi sama persis dengan kunci, الحياة kosong). Dari hlm. 62–63 (nomor 20–33): 168 kata ayat cocok, 1 tidak cocok (nomor 23, rujukan [التحريم: ٣]), 43 kata bukan ayat.

## Risks / Trade-offs

- [Browser di dalam WhatsApp (iOS) menolak atau terus meminta izin mikrofon] → Diuji di matriks; bila gagal, halaman mendeteksi browser itu dan menampilkan petunjuk membuka di Safari/Chrome.
- [Safari menghapus IndexedDB situs yang tidak dibuka 7 hari] → Rekaman biasanya terkirim dalam hitungan menit; status "belum terkirim" ditampilkan jelas. Ikon layar utama tidak terkena aturan ini.
- [HP iPhone menghentikan mikrofon saat layar terkunci atau aplikasi ke latar belakang] → Tidak bisa dicegah dari web; ditangani dengan simpan bertahap dan "lanjutkan" (keputusan 6).
- [Encoder MP3 di HP lama terlalu berat] → Diukur di laporan (CPU, panas, baterai sesi 10 menit); bila berat, pakai cara A dengan perbaikan durasi.
- [Tanzil simple di npm adalah versi 1.0.2 (2010)] → Bandingkan dengan unduhan resmi terbaru bila Dito bisa mengunduhnya.
- [Satu query D1 mengambil semua potongan satu bagian (sampai ±20 MB)] → Bila ternyata dibatasi di produksi, ganti dengan query per potongan.

## Migration Plan

Tidak ada data lama. Pemasangan: `wrangler deploy` ke akun Cloudflare Dito, dua database D1 (`utama`, `audio`) dibuat dengan `wrangler d1 create`. Rekaman uji dihapus setelah laporan fase 0 selesai.
