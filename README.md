# Nafahat · Setoran Matn

PWA setoran bacaan matn Al-'Aqidah Al-Wasithiyyah, kartu koreksi, dan latihan harian. Rencana dan spesifikasi per fase ada di `openspec/changes/`.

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

## Data contoh untuk demo (hanya lokal)

```sh
pnpm isi-demo --ulang            # hapus database lokal, isi data contoh, cetak tautan pribadi
pnpm isi-demo --ulang --turath   # sama, ditambah hlm. 62–63 Al-Wasithiyyah dari turath.io (impor biasa)
pnpm preview                     # lalu buka tautan yang dicetak (juga tersimpan di demo-tautan.txt)
```

Skrip `scripts/isi-demo.mjs` menjalankan `wrangler dev --local` sendiri, mengisi lewat API aplikasi, lalu berhenti. Ia **hanya** menyentuh `.wrangler/state` (semua perintah memakai `--local`); `--remote` ditolak. Tanpa `--ulang` ia menolak jalan bila database lokal sudah berisi orang.

Isinya: admin, ustadz, dan lima peserta (salah satunya di zona Makassar dan satu di Berlin); "Kitab Contoh" 4 halaman siap + 1 draf; penugasan, setoran (audio nada sintetis), koreksi, kartu, dan penilaian ustadz untuk 3 pekan lalu; latihan 6 hari terakhir; satu bentuk benar menunggu ustadz; dua harakat isian admin menunggu; pesan pengingat. Pekan ini: Ahmad belum setor, Fatimah menunggu koreksi, Yusuf sedang dikoreksi (draf), Maryam punya koreksi baru, Hasan sudah membukanya. Dengan `--turath`, Ahmad dan Fatimah mendapat hlm. 62–63 asli pekan ini.

Teks "Kitab Contoh" adalah **pengganti**, bukan matn: tiap kata satu huruf diulang (ببب تتت). Kutipan ayatnya diambil dari berkas Tanzil dan lapis berharakatnya diisi oleh pencocokan aplikasi. Harakat pada alur usulan peserta/isian admin hanya fathah di atas huruf pengganti. Tidak ada teks matn, ayat, atau harakat yang ditulis dari ingatan.

## Menguji

```sh
pnpm test                          # uji unit (pencocokan, penyimpanan) + uji Worker (API, hak akses, putus sinyal)
pnpm build && pnpm test:e2e        # rekam di layar Setor (cara A dan B): jeda, latar belakang, muat ulang, putus sinyal; ustadz memutar
pnpm build && pnpm test:alur        # alur penuh di Chromium: admin → ustadz menugaskan → setor → koreksi ketuk kata → kartu → latihan
pnpm test:e2e -- --menit 10        # ditambah rekaman 10 menit cara A dan B (±12 menit)
```

Uji e2e menghapus database lokal lalu mengisinya dengan tiga orang contoh (sesi `sesi-dito`, `sesi-ustadz`, `sesi-lain`). Butuh `ffmpeg`/`ffprobe` dan Playwright (dipakai dari instalasi global bila tidak ada di proyek).

## Pencocokan ayat (gerbang fase 0 b)

```sh
pnpm cocokkan -- --kunci data/matn/kunci-uji-62-63.json
```

Mengambil hlm. cetak 62–63 dari turath.io (buku 22665, `?page=9` dan `?page=10`), memasangkan kata di dalam ﴿ ﴾ dengan Tanzil simple lewat rujukan surah:ayat, lalu menulis laporan berdampingan ke `laporan/`. Teks turath disimpan di `data/matn/cache/` dan laporan di `laporan/`; keduanya **tidak di-commit**. Opsi: `--buku`, `--halaman 9,10`, `--segarkan` (ambil ulang dari turath.io).

Aturan: lapis berharakat hanya diisi bila kata cocok persis (kunci ketat) dengan mushaf. "Cocok longgar" hanya usulan; "tidak cocok" dan bukan ayat dibiarkan kosong. Nama surah baru ditambahkan di `data/matn/nama-surah.json`.

## Cek sendiri

Harakat halaman setoran terbuka untuk murid hanya sesudah setorannya terkirim (`worker/cek.js`). Yang tampil hanya kata berharakat dari mushaf atau yang sudah disetujui ustadz. Spesifikasi: `openspec/changes/cek-sendiri/`.

## Sirah

Tab Sirah: 30 perjalanan mengikuti urutan Ar-Rahiq Al-Makhtum (`data/sirah/perjalanan.json`), perjalanan 1–10 (sampai akhir masa Makkah) sudah berisi 62 surat di `data/sirah/<id>.json`; perjalanan tanpa `id` tampil "Segera hadir". Menambah perjalanan: beri `id` dan daftar nama `surat` di `perjalanan.json`, tulis `data/sirah/<id>.json`, lalu daftarkan di `src/lib/sirah/isi.js`. Setiap surat memilih `gambar` dari `TENGARA` di `gambar.js`; hanya peta Hijrah yang geografis. Setiap adegan wajib punya `jenis` dan halaman buku; `s` wajib punya nomor hadis (al-Bukhari atau Muslim) dan `q` wajib punya ayat (dijaga `test/unit/sirah.test.js`). Teksnya ditulis ulang, bukan salinan buku, dan belum diperiksa ustadz. Gambar (`src/lib/sirah/gambar.js`) hanya memuat tempat dan benda. Uji alurnya: `pnpm build && pnpm test:sirah`. Spesifikasi: `openspec/changes/sirah/`.

## Tanpa akun

Masuk tidak wajib. Tanpa akun, Mufradat, Sirah, dan Tilawah terbuka dan progresnya disimpan di localStorage (`nafahat-mufradat-tamu`, `nafahat-sirah-`, `nafahat-tilawah-`; bentuk dan aturannya di `src/lib/tamu.js`). Sesudah masuk, `src/layar/Pindah.jsx` mengirimnya ke `POST /api/pindah` (`worker/pindah.js`): akun kosong langsung diisi, akun yang sudah berisi dijawab 409 beserta pratinjaunya dan baru diganti bila orangnya memilih progres perangkat. `orang.progres_versi` menandai penggantian itu, supaya perangkat lain tidak mengirim balik surat lama. Uji alurnya: `pnpm build && pnpm test:tamu`. Spesifikasi: `openspec/changes/tanpa-akun/`.

## Istiqamah

Habit "Belajar bahasa Arab" dan "Belajar sirah" di Istiqamah tercentang sendiri lewat `GET /api/istiqamah?since=YYYY-MM-DD` (`worker/istiqamah.js`). Jawabannya hanya tanggal: hari dengan pelajaran atau murajaah mufradat yang selesai, dan hari dengan surat sirah yang selesai untuk pertama kali. Tanpa `since` jawabannya seluruh riwayat, dipakai Istiqamah untuk memindahkan hari-hari lama saat orangnya baru mulai memakai Istiqamah. Pemanggil memakai sesi Istiqamah; sesi itu diperiksa ke Supabase Istiqamah lalu dicocokkan lewat email Google, jadi kedua aplikasi harus memakai akun Google yang sama.

## Tilawah

Tab ini berlabel "Tafsir" di aplikasi (jalurnya tetap `/tilawah`), dan tab `/kata` (mufradat) berlabel "Bahasa Arab" / "Arabic".

Pembaca memilih surah dan rentang ayat, lalu membuka surat tafsir pendek yang mencakupnya. Isinya satu berkas statis per surah di `public/tilawah/<surah>.json`: `surat` (ayat `a`–`b`, judul, pertanyaan `tanya`, kutipan `isi` dengan `hlm` buku atau nomor `ayat` tafsir, opsional kalimat penghubung `sambung` dan ayat surah lain `kait`) dan `ayat` (`[Arab, terjemahan, tafsir]`). Kutipan ber-`hlm` dari Tafsīr Ijmāliyy 30 Juz (Nur Fajri Romadhon, nonkomersial); tafsir per ayat dari Al-Mukhtashar V1.0.0 dan terjemahan Kemenag V1.0.1, keduanya lewat QuranEnc.com. Surat satu surah wajib bersambung tanpa celah, dan kutipan Al-Mukhtashar wajib persis (dijaga `test/unit/tilawah.test.js`). Judul, pertanyaan, pilihan kutipan, dan pengelompokannya disusun dengan bantuan AI dan belum diperiksa ahli ilmu. Tabnya tampil untuk semua orang. Uji alurnya: `pnpm build && pnpm test:tilawah`. Spesifikasi: `openspec/changes/tilawah/`.

## Mengisi matn Al-Wasithiyyah

```sh
pnpm isi-matn --local              # seluruh kitab ke database lokal; --remote dipakai pemasangan otomatis
pnpm isi-matn --catat              # tulis ulang data/matn/al-wasithiyyah.json setelah teks diperiksa ulang
```

Mengambil 72 halaman web turath.io (buku 22665) dan mengisi 57 halaman setoran berstatus siap (hlm. cetak 53–134). Kalimat yang terpotong pergantian halaman digabung (mis. 62–63); enam halaman yang hanya berisi daftar isi bab dilewati. Repo hanya menyimpan **sidik** tiap halaman, bukan teksnya: bila teks sumber berubah, skrip berhenti tanpa menulis. Halaman yang sudah ada di database tidak disentuh, jadi aman dijalankan pada setiap pemasangan.

## Memasang ke Cloudflare (workers.dev, gratis)

Butuh akun Cloudflare (paket gratis, tanpa kartu kredit). Pemasangan berjalan otomatis lewat GitHub Actions (`.github/workflows/pasang.yml`) setiap kali `master` berubah, atau manual dari tab **Actions → Pasang ke Cloudflare → Run workflow**. Semuanya bisa disiapkan dari browser HP.

1. **Token API Cloudflare**: dash.cloudflare.com → My Profile → API Tokens → Create Token → templat *Edit Cloudflare Workers* → tambahkan izin **Account · D1 · Edit** → Create. Catat juga **Account ID** (Workers & Pages → kolom kanan).
2. **Subdomain workers.dev**: buka Workers & Pages sekali; bila diminta, pilih nama subdomain.
3. **Rahasia repo** (GitHub → Settings → Secrets and variables → Actions → New repository secret):
   - `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (wajib)
   - `QF_CLIENT_ID`, `QF_CLIENT_SECRET` (fitur mufradat; tanpa ini `/api/mufradat/surah` menjawab 503)
   - `GOOGLE_CLIENT_ID`, `ADMIN_EMAIL`: Client ID OAuth *Web application* dan email Google admin pertama
   - `ADMIN_NAMA` (opsional)
   - `ISTIQAMAH_SUPABASE_URL`, `ISTIQAMAH_SUPABASE_ANON_KEY` (opsional; bawaannya proyek Istiqamah yang dipakai sekarang, lihat `worker/istiqamah.js`)
4. Jalankan workflow. Ia menguji, membuat database D1 `nafahat-utama` dan `nafahat-audio` bila belum ada, menjalankan migrasi, build, deploy, lalu memasukkan admin pertama.
5. Buka aplikasi lalu masuk dengan Google memakai `ADMIN_EMAIL`. Orang lain cukup masuk dengan Google (otomatis murid); ubah perannya di Kelola kelas > Orang.

Domain sendiri: `https://nafahat.lzadhito.com` (diatur di `routes` pada `wrangler.jsonc`). Sebelum deploy, `lzadhito.com` harus berstatus aktif di Cloudflare dan token API harus mencakup zona itu. Sesi masuk tersimpan per alamat, jadi setiap perangkat perlu masuk lagi di alamat baru; biarkan antrean unggah di alamat lama selesai dulu. Untuk masuk dengan Google, tambahkan alamat ini ke *Authorized JavaScript origins*.

Repo ini publik, jadi log Actions terbaca siapa saja: skrip pemasangan tidak pernah mencetak rahasia. `database_id` di `wrangler.jsonc` sengaja tetap `GANTI-…`; `scripts/siapkan-d1.mjs` mengisinya di salinan kerja CI berdasarkan nama database.

Pemasangan manual dari komputer tetap bisa:

```sh
pnpm wrangler login
pnpm wrangler d1 create nafahat-utama     # salin database_id ke wrangler.jsonc
pnpm wrangler d1 create nafahat-audio     # salin database_id ke wrangler.jsonc
pnpm wrangler d1 migrations apply nafahat-utama --remote
pnpm wrangler d1 migrations apply nafahat-audio --remote
pnpm wrangler secret put QF_CLIENT_ID && pnpm wrangler secret put QF_CLIENT_SECRET
pnpm run deploy                              # alamat: https://nafahat.<subdomain>.workers.dev
ADMIN_EMAIL=email@anda node scripts/admin-awal.mjs   # admin pertama, masuk dengan Google
```

Tautan pribadi (`buat-admin.mjs`, `isi-demo`) hanya berlaku di lokal, yaitu saat `GOOGLE_CLIENT_ID` kosong. Di produksi satu-satunya jalan masuk adalah Google.

## Bahasa

Teks Indonesia di kode adalah kuncinya: `t('Simpan')`, `t('{n} kata', { n })`, atau `tj()` bila isinya elemen JSX. Padanan Inggrisnya di `src/bahasa/en/*.json` (`antarmuka`, `server`, `sirah`, `pahami`, `ayat`); `{n|word|words}` memilih bentuk tunggal atau jamak, dan teks tanpa padanan tampil dalam bahasa Indonesia. Bahasa bawaan di browser adalah Inggris; pilihannya di layar Masuk dan Akun, disimpan per perangkat. Uji e2e memilih bahasa Indonesia sendiri. Pesan dari Worker dikirim dalam bahasa Indonesia lalu diterjemahkan di perangkat. `node scripts/cari-teks.mjs` mencari teks yang belum lewat `t()` atau belum ada di kamus; `test/unit/bahasa.test.js` gagal bila ada yang terlewat.

Mufradat dalam bahasa Inggris (`?b=en`): arti per kata dari Quran Foundation, terjemahan Saheeh International dari QuranEnc, arti kata inti dari `data/mufradat/inti-en.json`. Setiap kata membawa arti Indonesianya (`asal`) supaya progres tetap sama ketika bahasa diganti. Soal kata mirip dimatikan karena QuranEnc tidak punya Al-Mukhtashar berbahasa Inggris. Isi Tilawah dan pesan pengingat WhatsApp tetap berbahasa Indonesia. Teks Inggris Sirah, Pahami Surah, dan kata inti diterjemahkan dengan bantuan AI dan belum diperiksa ustadz.

## Struktur

- `src/` aplikasi (Solid), `src/lib/rekam/` perekam A/B, penyimpanan IndexedDB, antrean unggah
- `src/lib/matn/` normalisasi, pembaca turath, penyejajaran, laporan
- `worker/` Worker API + migrasi D1 (`utama` untuk metadata, `audio` untuk potongan ≤512 KB)
- `data/quran/` sidik dan lisensi Tanzil, jumlah ayat per surah; `data/matn/` kunci uji dan nama surah
- `docs/fase0/hasil-uji.md` matriks uji HP asli (lewat layar Setor)

## Lisensi

GPL-3.0-atau-lebih-baru (`LICENSE`). Teks Al-Qur'an: Tanzil Quran Text (Simple) © Tanzil.net, CC BY 3.0, tanpa ubahan, https://tanzil.net (`data/quran/LICENSE-tanzil.txt`). Kutipan tafsir di `data/mufradat/pahami.json` berasal dari Tafsīr Ijmāliyy 30 Juz (Nur Fajri Romadhon), hanya untuk pemakaian non-komersial, dan tidak termasuk GPL. Encoder MP3: lamejs (LGPL-3.0).
