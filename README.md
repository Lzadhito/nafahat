# Nafahat

PWA untuk memahami Al-Qur'an dan sirah: Bahasa Arab (arti kata Al-Qur'an), Sirah, dan Tafsir (tafsir pendek dari ayat yang baru dibaca). Kelas matn, beserta alat ustadz dan adminnya, pindah ke aplikasi Belajar Islam Perlahan (https://bip.lzadhito.com); tautan lamanya diteruskan ke sana (`tautanKelas` di `src/rute.js`). Rencana dan spesifikasi per fase ada di `openspec/changes/`.

Teknologi: Solid 2 + daisyUI 5 (Tailwind 4, Vite 8), Cloudflare Worker + D1 (paket gratis), Vitest, pnpm.

## Menjalankan di komputer

```sh
corepack enable          # sekali, supaya pnpm sesuai packageManager
pnpm install
pnpm wrangler d1 migrations apply nafahat-utama --local
```

Buat akun lokal (tautan pribadi dicetak; sidiknya masuk database lokal):

```sh
node scripts/buat-akun.mjs http://localhost:8787 "Nama Anda"   # lalu jalankan perintah wrangler yang dicetak
```

Lalu:

```sh
pnpm preview             # build + wrangler dev di http://localhost:8787
```

`pnpm dev` (Vite, http://localhost:5173) meneruskan `/api` ke `wrangler dev` di port 8787, jadi jalankan keduanya bila ingin hot reload.

## Menguji

```sh
pnpm test                          # uji unit + uji Worker (API, hak akses)
pnpm build && pnpm test:mufradat   # alur tiap tab di Chromium; juga test:sirah dan test:tilawah
```

Uji e2e menghapus database lokal lalu mengisinya dengan orang contoh. Butuh Playwright (dipakai dari instalasi global bila tidak ada di proyek).

## Salatku

Dari tab Bahasa Arab (`/kata/shalat`): surah yang dibaca orangnya saat salat, dan ayat mana yang sudah dipahami. Orangnya memilih surahnya sendiri (bawaan: Al-Ikhlas, Al-'Asr, Al-Kautsar, Al-Falaq, An-Nas; Al-Fatihah selalu ada). Tombol Belajar mendahulukan surah itu sesudah Al-Fatihah. Pelajaran berakhir di ayat salat yang katanya baru dikenal; ayat yang semua katanya dikenal bisa dibaca tanpa terjemahan; surah yang dipahami seluruhnya membuka suratnya sekali. Aplikasi tidak menanyakan, menghitung, atau mengingatkan salatnya.

Daftar surah tersimpan di `mufradat_salat` (`PUT /api/mufradat/salat`). Ayat yang sudah dibaca dan surat yang sudah dibuka (`nafahat-shalat-<id>`) hanya ada di perangkat. Ruku', sujud, dan tasyahud menunggu pemeriksaan ustadz. Diuji di `pnpm test:mufradat` dan `pnpm test:quest`. Spesifikasi: `openspec/changes/salatku/`.

## Sirah

Tab Sirah: 30 perjalanan mengikuti urutan Ar-Rahiq Al-Makhtum (`data/sirah/perjalanan.json`), isi suratnya di `data/sirah/<id>.json`; perjalanan tanpa `id` tampil "Segera hadir". Menambah perjalanan: beri `id` dan daftar nama `surat` di `perjalanan.json`, tulis `data/sirah/<id>.json`, lalu daftarkan di `src/lib/sirah/isi.js`. Setiap surat memilih `gambar` dari `TENGARA` di `gambar.js` dan boleh menaruh satu `benda` dari `barang.js` di depannya, hanya bila benda itu disebut kisahnya sendiri; langit, bukit, dan isian di belakangnya berbeda di setiap surat; hanya peta Hijrah yang geografis. Setiap adegan wajib punya `jenis` dan halaman buku; `s` wajib punya nomor hadis (al-Bukhari, Muslim, atau `sunan` yang dinilai sahih atau hasan oleh Al-Albani), `kitab` merujuk kitab pembanding di `data/sirah/kitab.json`, dan `q` wajib punya ayat (dijaga `test/unit/sirah.test.js`). Tombol "Makna dan tafsir" di adegan ayat (`src/komponen/LembarAyat.jsx`, `src/lib/sirah/ayat.js`) memakai tafsir dari `public/tilawah` dan Kartu Kata, jadi adegan ayat baru cukup punya `surah` dan `ayat`. Setiap kisah wajib punya `pelajaran` (≤140 huruf) dengan halaman kitab atau nomor hadis. Teksnya ditulis ulang, bukan salinan buku, dan belum diperiksa ustadz. Gambar (`src/lib/sirah/gambar.js`, bentuk dasarnya di `benda.js`) hanya memuat tempat dan benda, dan cahayanya selalu dari kiri. Gambar Tafsir (`src/lib/tilawah/adegan.js`) memakai bentuk dasar yang sama, jadi mengubah `benda.js` atau `barang.js` mengubah keduanya. Nama yang bisa diketuk ada di `data/sirah/orang.json` (`di` mencatat surat dan nomor adegan yang menyebutnya) dan baris tahun di `data/sirah/waktu.json`; keduanya dijaga `test/unit/orang.test.js`, jadi memperbarui adegan berarti memeriksa keduanya juga. Uji alurnya: `pnpm build && pnpm test:sirah`. Spesifikasi: `openspec/changes/sirah/`.

## Halaman depan

`src/layar/Beranda.jsx` tampil di `/` untuk yang baru pertama kali datang lewat browser, dan selalu di `/#/tentang`. Yang sudah pernah membuka aplikasinya, punya sesi, atau memasangnya di HP langsung ke layar awal (`pengunjungBaru` di `src/rute.js`). Contoh ayat dan artinya ada di `data/beranda.json`, disalin dari sumber terbitan tanpa diubah (dijaga `test/unit/beranda.test.js`). Gambar pratinjau tautan: `public/bagikan.png`.

## Perkenalan

Orang yang baru mendaftar melihat perkenalan Sirah (`src/layar/KenalanSirah.jsx`) di layar awal. Server menandai akun yang baru dibuat dengan `baru` pada jawaban `/api/masuk-google`; tandanya disimpan di perangkat (`src/lib/kenalan.js`) sampai perkenalannya selesai atau dilewati. Yang sudah membaca kisah sebelum mendaftar tidak melihatnya. Perkenalan Bahasa Arab (`src/layar/KenalanArab.jsx`) tampil di `/kata`, juga tanpa akun, selama target belajar belum dipilih. Spesifikasi: `openspec/changes/perkenalan/`.

## Tanpa akun

Masuk tidak wajib. Tanpa akun, Mufradat, Sirah, dan Tilawah terbuka dan progresnya disimpan di localStorage (`nafahat-mufradat-tamu`, `nafahat-sirah-`, `nafahat-tilawah-`; bentuk dan aturannya di `src/lib/tamu.js`). Sesudah masuk, `src/layar/Pindah.jsx` mengirimnya ke `POST /api/pindah` (`worker/pindah.js`): akun kosong langsung diisi, akun yang sudah berisi dijawab 409 beserta pratinjaunya dan baru diganti bila orangnya memilih progres perangkat. `orang.progres_versi` menandai penggantian itu, supaya perangkat lain tidak mengirim balik surat lama. Uji alurnya: `pnpm build && pnpm test:tamu`. Spesifikasi: `openspec/changes/tanpa-akun/`.

## Istiqamah

Habit "Belajar bahasa Arab" dan "Belajar sirah" di Istiqamah tercentang sendiri lewat `GET /api/istiqamah?since=YYYY-MM-DD` (`worker/istiqamah.js`). Jawabannya hanya tanggal: hari dengan pelajaran atau murajaah mufradat yang selesai, dan hari dengan surat sirah yang selesai (termasuk dibaca ulang). Tanpa `since` jawabannya seluruh riwayat, dipakai Istiqamah untuk memindahkan hari-hari lama saat orangnya baru mulai memakai Istiqamah. Pemanggil memakai sesi Istiqamah; sesi itu diperiksa ke Supabase Istiqamah lalu dicocokkan lewat email Google, jadi kedua aplikasi harus memakai akun Google yang sama.

Di Nafahat, hari belajar mencakup bahasa Arab, Sirah, dan Tafsir (`/api/belajar`, `src/lib/belajar.js`). Istiqamah hanya ditawarkan di Akun; panggilan darinya dicatat di `orang.istiqamah_sinkron`, dan yang sudah tersambung melihat status sambungannya.

## Teman

Tombol ikon di kepala layar (`src/komponen/TombolTeman.jsx`) melebar dengan label selama halaman Teman terbuka, dan bersegel merah bila ada surat. Halaman `/teman` berisi semuanya: cari nama depan, surat, pengikut baru, umpan siapa yang belajar (hari ini, kemarin, sepekan ini; yang tidak belajar tidak disebut), semua orang lain yang juga belajar, tombol ajak teman (membagikan alamat aplikasinya), dan daftar semua teman. Surat berkalimat siap pakai, atau tulisan sendiri paling panjang 200 huruf tanpa saringan. Teman berarti saling mengikuti.

Aturan privasinya dipegang Worker (`worker/teman.js`, dijaga `test/worker/teman.test.js`): semua akun aktif tampil di daftar sejak awal, kecuali yang memilih "Sembunyikan aku" di pemberitahuan satu kali atau mematikannya di Akun; ikhwan dan akhwat saling melihat; yang belum berteman hanya melihat nama depan; teman melihat satu tanggal belajar terakhir dalam sepekan; dua sakelar di Akun mematikan keduanya. Blokir memutus dua arah. Laporan tersimpan di `teman_lapor` dan dibaca pemilik lewat konsol D1 (`SELECT dilapor, count(*) FROM teman_lapor GROUP BY dilapor`); tiga pelapor menyembunyikan orangnya dari daftar. Kalimat surat dan pilihan doa belum diperiksa ustadz. Uji alurnya: `pnpm build && pnpm test:teman`.

## Layar pembuka

Saat aplikasi dibuka dari awal (tidak saat dimuat ulang atau kembali dari latar belakang), layar pembuka menampilkan hadis tentang nafahat, lalu kata نفحات terbang dan menjadi ikon aplikasi. Teksnya ditulis langsung di `index.html` supaya tampil sebelum JS dimuat; animasinya di `src/lib/pembuka.js`. Hadisnya tampil 10 detik sejak terlihat. Ketukan atau tombol apa pun melewati waktu membaca lalu memutar animasinya; ketukan kedua menutupnya. Layar ini tampil lagi saat orang kembali sesudah semenit atau lebih di latar belakang.

Sumber: ath-Thabrani, al-Mu'jam al-Kabir 720, dari Anas bin Malik ([Turath](https://app.turath.io/book/1733?page=841)). Dinilai hasan oleh al-Albani dalam as-Silsilah ash-Shahihah 1890 karena syawahidnya, meski sanad ini sendiri beliau nilai lemah ([Turath](https://app.turath.io/book/9442?page=2705)). Lafal yang mirip, "Uthlubul khaira dahrakum kullah…", beliau nilai lemah di Dha'if al-Jami' 902. Terjemahannya disusun dengan bantuan AI.

## Foto kata

Kata yang bendanya bisa dilihat punya foto di pelajaran Bahasa Arab (`data/mufradat/foto.json`, berkasnya di `public/kata/`, logikanya di `src/lib/mufradat/gambar.js`). Baru untuk Al-Fatihah dan Juz 30. Semua foto CC BY 2.0 dari Flickr lewat Open Images; tanpa manusia dan hewan, dan tidak ada foto untuk perkara gaib. Menambah foto: satu baris di `foto.json` (lema, berkas 720×450, pemotret, tautan) dan, bila mirip foto lain, masukkan ke `KELOMPOK` supaya tidak menjadi pengecoh.

## Gerak

Semua animasi aplikasi ada di `src/gerak.css`, di dalam `prefers-reduced-motion: no-preference`; aturannya ditulis di kepala berkas itu. `munculSaatTerlihat` (`src/lib/gerak.js`) memunculkan elemen saat tergulir ke layar, dan `komponen/Taburan.jsx` menaburkan serpihan kertas sesudah pelajaran bahasa Arab (tidak dipakai di Sirah). Di kisah sirah, kamera dan cahaya gambar mengikuti adegan (waktunya dibaca dari teks, `src/lib/sirah/suasana.js`), dan peta menampilkan jejak kaki di jalan yang sudah ditempuh. Sesudah pelajaran, kata baru terbang ke tempatnya di mushaf. Bagian gambar sirah yang bergerak diberi kelas `g-…` di `src/lib/sirah/gambar.js`: pohon, awan, kapal, dan api. Hanya `transform` yang berulang di dalam gambar, supaya tetap lancar di HP.

## Surat sebelum belajar

Kisah Sirah yang baru, singgahan Tafsir yang baru, dan setiap pelajaran Bahasa Arab didahului surat bersegel yang dibuka sendiri, lalu kertasnya membesar menjadi doa dari Thaha: 114 (`src/komponen/SuratBelajar.jsx`). Tampil setiap kali mulai belajar; tidak tampil saat membaca ulang, kembali dari Tafsir, atau ikut tes penempatan. Ayatnya doa umum meminta ilmu, jadi layarnya tidak menyebutnya doa khusus sebelum belajar. Teks dan terjemahannya sama dengan `public/tilawah/20.json` (dijaga `test/unit/suratBelajar.test.js`). Spesifikasi: `openspec/changes/surat-belajar/`.

## Tilawah

Tab ini berlabel "Tafsir" di aplikasi (jalurnya tetap `/tilawah`), dan tab `/kata` (mufradat) berlabel "Bahasa Arab" / "Arabic".

Berandanya perjalanan 30 juz: tiap juz berupa peta singgahan, dan tiap singgahan berisi tebakan ("ayat mana yang dibicarakan kalimat ini?"), bacaan, lalu segel. Sebelum tebakan, pembaca membuka halaman mushaf (`BacaQuran`, bisa dilewati dari tombol di atasnya): `src/lib/tilawah/mushaf.js` membagi 604 halaman mushaf Madinah ke semua singgahan, 1–4 halaman sekali duduk, sehingga menyelesaikan 30 juz berarti khatam. Halaman yang dibaca tersimpan sebagai `h<nomor>` di `tilawah_surat`. Ayat yang akan dipelajari tidak ditandai di sana karena itulah jawaban tebakannya. Isinya `data/tafsir/juz<n>.json` yang didaftarkan di `src/lib/tilawah/juz.js`; juz tanpa berkas tampil "Segera hadir". Urutannya mengikuti Tafsīr Ijmāliyy, dan nama singgahan, soal, serta kalimat penyambung adalah kalimat buku itu dengan `hlm`; jawabannya selalu ayat, ditampilkan dengan teks Arab dan terjemahannya. Pilihan dari ayat panjang memakai `potong` (bagian terjemahan) dan `kata` ([awal, akhir] nomor kata Arabnya); keduanya harus memuat bagian ayat yang sama. Tafsīr Ijmāliyy ditonjolkan; Al-Mukhtashar hanya pendamping, selalu kecil dan terlipat (`TafsirLipat`). Hal yang ada di buku tetapi tidak di ayat dan Al-Mukhtashar diberi `rinci`. Menambah juz: cocokkan setiap kutipan dengan PDF bukunya (halaman PDF = halaman cetak + 8; PDF tidak disimpan di repo), dan jangan mengubah urutan singgahan yang sudah terbit karena id-nya (`j1-3`) tersimpan sebagai progres di `tilawah_surat`. Tebakan dan jadwal mengulang (1, 3, 7, 30 hari) hanya ada di perangkat. Setiap singgahan punya gambar yang berubah mengikuti halaman bacaannya: Juz 1 dan 2 digambar satu-satu di `src/lib/tilawah/gambar.js`, sesudahnya disusun `src/lib/tilawah/adegan.js` dari teks `gambar` di datanya; gambarnya hanya memuat tempat, benda, tumbuhan, dan langit. Dijaga `test/unit/perjalananTafsir.test.js`; spesifikasi: `openspec/changes/tafsir-perjalanan/`.

Lewat "Baru selesai tilawah?" (`/tilawah/pilih`), pembaca memilih surah dan rentang ayat, lalu membuka surat tafsir pendek yang mencakupnya. Isinya satu berkas statis per surah di `public/tilawah/<surah>.json`: `surat` (ayat `a`–`b`, kutipan `isi` dengan `hlm` buku atau nomor `ayat` tafsir, opsional ayat surah lain `kait`) dan `ayat` (`[Arab, terjemahan, tafsir]`). Kutipan ber-`hlm` dari Tafsīr Ijmāliyy 30 Juz (Nur Fajri Romadhon, nonkomersial); tafsir per ayat dari Al-Mukhtashar V1.0.0 dan terjemahan Kemenag V1.0.1, keduanya lewat QuranEnc.com. Surat satu surah wajib bersambung tanpa celah, dan kutipan Al-Mukhtashar wajib persis (dijaga `test/unit/tilawah.test.js`). Aplikasi tidak punya pengajar, jadi isinya bersandar pada sumber terbitan: tidak ada judul, pertanyaan, atau kalimat penghubung buatan. Pilihan kutipan dan pengelompokan ayat masih disusun dengan bantuan AI, belum diperiksa ahli ilmu, dan ditandai di layarnya. Tabnya tampil untuk semua orang. Uji alurnya: `pnpm build && pnpm test:tilawah`. Spesifikasi: `openspec/changes/tilawah/`.

Dalam bahasa Inggris, tab Tafsir membaca `public/tilawah/en/<surah>.json`: ayat dan pengelompokannya sama, terjemahannya Saheeh International (QuranEnc.com), tafsirnya Al-Mukhtasar bahasa Inggris (Quranic Universal Library; 2:3, 4:98, 14:49, 37:165, dan 42:49 tidak ada). Kalimat buku (nama singgahan, kutipan, potongan pilihan jawaban) diterjemahkan dari `src/bahasa/en/tafsir.json`; terjemahannya dibantu AI dan belum diperiksa. Berkas `en/` dibuat ulang dengan `node scripts/buat-tafsir-en.mjs [folder unduhan]` sesudah mengubah `public/tilawah/*.json`. Dijaga `test/unit/tafsir-en.test.js`.

## Quest: surah salat dan sehari bersama sirah

Dua quest tanpa skor: yang dipahami dibawa satu ke hari itu, ditanyakan lagi besoknya, dan meredup sampai disegarkan (1, 3, 7, 30 hari). Tidak ada yang terkunci, dan aplikasi tidak pernah menanyakan ibadahnya, hanya apa yang diingat.

- Pesan surah salat (`/tilawah/salat/<surah>`, `data/quest/salat.json`): Al-Fatihah dan lima surah pendek, ayat demi ayat bersama tafsirnya. Dibuka dari Salatku.
- "Sehari bersama sirah" (`/sirah/sehari`, `data/quest/momen.json`): tujuh momen dalam sehari, masing-masing dengan kisah dan pelajaran yang sudah ada di `data/sirah`.

Yang dipahami disimpan sebagai `p<surah>` di `tilawah_surat` dan `m-<kisah>` di `sirah_surat`, jadi ikut akun tanpa migrasi; momen tidak menyegel kisah di petanya. Yang dibawa dan jadwalnya hanya di perangkat (`src/lib/quest/toko.js`). Pencocokan momen dengan pelajaran dan pemilihan kutipannya dibantu AI dan belum diperiksa ustadz, dan ditandai di layarnya. Uji alurnya: `pnpm build && pnpm test:quest`. Spesifikasi: `openspec/changes/quest-salat-sehari/`.

Huruf ﷺ digambar dari subset Amiri (`src/fonts/Amiri-shalawat.woff2`) supaya sama di semua perangkat.

## Memasang ke Cloudflare (workers.dev, gratis)

Butuh akun Cloudflare (paket gratis, tanpa kartu kredit). Pemasangan berjalan otomatis lewat GitHub Actions (`.github/workflows/pasang.yml`) setiap kali `master` berubah, atau manual dari tab **Actions → Pasang ke Cloudflare → Run workflow**. Semuanya bisa disiapkan dari browser HP.

1. **Token API Cloudflare**: dash.cloudflare.com → My Profile → API Tokens → Create Token → templat *Edit Cloudflare Workers* → tambahkan izin **Account · D1 · Edit** → Create. Catat juga **Account ID** (Workers & Pages → kolom kanan).
2. **Subdomain workers.dev**: buka Workers & Pages sekali; bila diminta, pilih nama subdomain.
3. **Rahasia repo** (GitHub → Settings → Secrets and variables → Actions → New repository secret):
   - `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (wajib)
   - `QF_CLIENT_ID`, `QF_CLIENT_SECRET` (fitur mufradat; tanpa ini `/api/mufradat/surah` menjawab 503)
   - `GOOGLE_CLIENT_ID`: Client ID OAuth *Web application*
   - `ISTIQAMAH_SUPABASE_URL`, `ISTIQAMAH_SUPABASE_ANON_KEY` (opsional; bawaannya proyek Istiqamah yang dipakai sekarang, lihat `worker/istiqamah.js`)
4. Jalankan workflow. Ia menguji, membuat database D1 `nafahat-utama` bila belum ada, menjalankan migrasi, build, lalu deploy.
5. Buka aplikasi lalu masuk dengan Google; akunnya dibuat otomatis.

### Statistik pemakaian (PostHog Cloud, opsional)

Isi **variabel** repo (bukan rahasia) `VITE_POSTHOG_KEY` dengan *Project API key* (`phc_...`) dari PostHog (GitHub → Settings → Secrets and variables → Actions → Variables), lalu jalankan ulang workflow. Region: US Cloud (bawaan, tidak perlu `VITE_POSTHOG_HOST`). Dibaca saat build; tanpa kunci tidak ada yang dimuat. `posthog-js` dimuat lewat `import()` terpisah sesudah halaman selesai dan peramban menganggur, tidak masuk bundel utama. Yang dikirim hanya jalur layar, pasang aplikasi (`pwa_install`), dan buka dari layar utama (`app_open`); autocapture, rekaman sesi, heatmap, dan profil orang mati. Mode dev dan perangkat dengan Do Not Track tidak mengirim apa pun. Untuk mengecualikan perangkatmu sendiri, buka sekali `https://nafahat.lzadhito.com/?analytics=off` (`?analytics=on` menyalakannya lagi).

Domain sendiri: `https://nafahat.lzadhito.com` (diatur di `routes` pada `wrangler.jsonc`). Sebelum deploy, `lzadhito.com` harus berstatus aktif di Cloudflare dan token API harus mencakup zona itu. Sesi masuk tersimpan per alamat, jadi setiap perangkat perlu masuk lagi di alamat baru. Untuk masuk dengan Google, tambahkan alamat ini ke *Authorized JavaScript origins*.

Repo ini publik, jadi log Actions terbaca siapa saja: skrip pemasangan tidak pernah mencetak rahasia. `database_id` di `wrangler.jsonc` sengaja tetap `GANTI-…`; `scripts/siapkan-d1.mjs` mengisinya di salinan kerja CI berdasarkan nama database.

Pemasangan manual dari komputer tetap bisa:

```sh
pnpm wrangler login
pnpm wrangler d1 create nafahat-utama     # salin database_id ke wrangler.jsonc
pnpm wrangler d1 migrations apply nafahat-utama --remote
pnpm wrangler secret put QF_CLIENT_ID && pnpm wrangler secret put QF_CLIENT_SECRET
pnpm run deploy                              # alamat: https://nafahat.<subdomain>.workers.dev
```

Tautan pribadi (`buat-akun.mjs`) hanya berlaku di lokal, yaitu saat `GOOGLE_CLIENT_ID` kosong. Di produksi satu-satunya jalan masuk adalah Google.

## Bahasa

Teks Indonesia di kode adalah kuncinya: `t('Simpan')`, `t('{n} kata', { n })`, atau `tj()` bila isinya elemen JSX. Padanan Inggrisnya di `src/bahasa/en/*.json` (`antarmuka`, `server`, `sirah`, `pahami`, `ayat`); `{n|word|words}` memilih bentuk tunggal atau jamak, dan teks tanpa padanan tampil dalam bahasa Indonesia. Bahasa bawaan di browser adalah Inggris; pilihannya di layar Masuk dan Akun, disimpan per perangkat. Uji e2e memilih bahasa Indonesia sendiri. Pesan dari Worker dikirim dalam bahasa Indonesia lalu diterjemahkan di perangkat. `node scripts/cari-teks.mjs` mencari teks yang belum lewat `t()` atau belum ada di kamus; `test/unit/bahasa.test.js` gagal bila ada yang terlewat.

Mufradat dalam bahasa Inggris (`?b=en`): arti per kata dari Quran Foundation, terjemahan Saheeh International dari QuranEnc, arti kata inti dari `data/mufradat/inti-en.json`. Setiap kata membawa arti Indonesianya (`asal`) supaya progres tetap sama ketika bahasa diganti. Soal kata mirip dimatikan karena QuranEnc tidak punya Al-Mukhtashar berbahasa Inggris. Isi Tilawah tetap berbahasa Indonesia. Teks Inggris Sirah, Pahami Surah, dan kata inti diterjemahkan dengan bantuan AI dan belum diperiksa ustadz.

## Struktur

- `src/` aplikasi (Solid): `src/layar/` layar, `src/lib/` logika mufradat, sirah, dan tilawah
- `worker/` Worker API + migrasi D1. Tabel kelas matn lama (`kitab` sampai `penilaian` di migrasi 0001–0007 dan 0011) sengaja belum dihapus: datanya disalin ke BIP dulu
- `data/quran/` sidik dan lisensi Tanzil (dipakai uji), jumlah ayat per surah

## Lisensi

GPL-3.0-atau-lebih-baru (`LICENSE`). Teks Al-Qur'an: Tanzil Quran Text (Simple) © Tanzil.net, CC BY 3.0, tanpa ubahan, https://tanzil.net (`data/quran/LICENSE-tanzil.txt`). Kutipan tafsir di `data/mufradat/pahami.json`, `data/tafsir/`, dan `public/tilawah/` yang ber-`hlm` berasal dari Tafsīr Ijmāliyy 30 Juz (Nur Fajri Romadhon), hanya untuk pemakaian non-komersial, dan tidak termasuk GPL; begitu juga terjemahan Inggrisnya di `src/bahasa/en/tafsir.json` dan `public/tilawah/en/`.
