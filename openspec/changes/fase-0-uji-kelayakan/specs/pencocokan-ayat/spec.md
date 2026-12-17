# Spec Delta

## Purpose

Mengisi lapis berharakat untuk kata-kata ayat dalam matn secara otomatis dari teks mushaf tepercaya, dan menandai dengan jelas setiap kata yang tidak bisa dipasangkan, tanpa pernah menebak.

## ADDED Requirements

### Requirement: Teks hanya dari sumber yang ditentukan
Sistem SHALL mengambil teks gundul matn hanya dari masukan manusia (salinan dari turath.io, edisi tahqiq Asyraf 'Abdul Maqshud) dan teks berharakat ayat hanya dari berkas mushaf yang ditentukan, serta mencatat asal dan versi keduanya.

#### Scenario: Asal tercatat
- **WHEN** sebuah halaman selesai dicocokkan
- **THEN** hasilnya mencatat sumber matn, nama dan versi berkas mushaf, serta sidik berkasnya

#### Scenario: Teks sumber tidak ada
- **WHEN** teks matn atau berkas mushaf tidak tersedia
- **THEN** proses berhenti dengan pesan, dan tidak ada kata yang diisi

### Requirement: Pemasangan kata ayat lewat rujukan
Sistem SHALL memasangkan setiap kata pada nomor bertanda ayat dengan kata di ayat yang dirujuk (surah:ayat, boleh lebih dari satu ayat), membandingkan dengan kunci tanpa harakat dan tanda waqaf.

#### Scenario: Kata cocok
- **WHEN** kunci kata matn sama dengan kunci kata mushaf di posisi yang sejajar
- **THEN** lapis berharakat kata itu diisi persis dengan bentuk mushaf dan asalnya ditandai "mushaf"

#### Scenario: Beda ejaan huruf
- **WHEN** kata matn hanya cocok setelah varian huruf disamakan (mis. bentuk hamzah pada alif, ى dan ي, ة dan ه)
- **THEN** lapis berharakat tetap kosong, kata ditandai "cocok longgar", dan bentuk mushaf ditampilkan sebagai usulan untuk disetujui manusia

#### Scenario: Tanda waqaf diabaikan
- **WHEN** teks mushaf memuat tanda waqaf atau tanda hizb di antara kata
- **THEN** tanda itu tidak dihitung sebagai kata dan tidak masuk lapis berharakat

### Requirement: Kutipan sebagian ayat
Sistem SHALL menangani matn yang hanya mengutip sebagian ayat, dengan memasangkan urutan kata matn ke urutan kata yang bersambung di dalam ayat.

#### Scenario: Kutipan di tengah ayat
- **WHEN** matn mengutip kata-kata dari tengah sebuah ayat
- **THEN** kata-kata itu dipasangkan ke posisi yang benar di ayat, dan kata ayat di luar kutipan diabaikan

### Requirement: Harakat akhir mengikuti washl
Sistem SHALL memakai harakat akhir dalam bentuk bacaan sambung (washl) seperti tertulis di mushaf, termasuk pada kata terakhir kutipan.

#### Scenario: Kata terakhir kutipan
- **WHEN** kutipan berhenti di tengah ayat
- **THEN** kata terakhirnya tetap memakai harakat akhir seperti di mushaf, bukan bentuk waqaf

### Requirement: Kegagalan ditandai, tidak ditebak
Sistem SHALL membiarkan lapis berharakat kosong dan memberi tanda untuk setiap kata yang tidak cocok, tidak ditemukan, atau bukan ayat.

#### Scenario: Kata tidak cocok
- **WHEN** kunci kata matn berbeda dari kata mushaf di posisi itu
- **THEN** lapis berharakat kosong, kata ditandai "tidak cocok", dan bentuk mushaf ditampilkan hanya sebagai pembanding

#### Scenario: Bukan ayat
- **WHEN** nomor atau judul tidak punya rujukan surah:ayat
- **THEN** semua katanya ditandai "kosong: bukan ayat" dan tidak diisi

### Requirement: Laporan pemeriksaan berdampingan
Sistem SHALL menghasilkan laporan per halaman yang menampilkan lapis gundul dan berharakat berdampingan per kata, beserta jumlah kata cocok, tidak cocok, dan kosong.

#### Scenario: Contoh uji hlm. 62–63
- **WHEN** halaman 62–63 nomor 21–27 dicocokkan
- **THEN** sembilan kata ayat dari kunci uji (rencana bagian 9) terisi dengan bentuk yang sama dengan kunci, dan kata judul الحياة ditandai kosong
