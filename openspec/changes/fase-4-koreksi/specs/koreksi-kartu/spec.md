# Spec Delta

## ADDED Requirements

### Requirement: Satu ketukan satu kartu
Sistem SHALL membentuk kartu koreksi dari satu ketukan pada kata di layar koreksi tanpa langkah lain yang wajib, tanpa menghentikan pemutaran, dengan posisi waktu dimundurkan 5 detik.

#### Scenario: Ketuk kata yang sudah ditandai
- **WHEN** ustadz mengetuk kata yang sudah berada dalam kartu
- **THEN** kartu itu dibuka dan tidak ada kartu ganda

### Requirement: Draf dan pengiriman koreksi
Koreksi SHALL tersimpan otomatis sebagai draf yang tidak terlihat peserta; peserta melihatnya setelah ustadz menekan Kirim koreksi, termasuk koreksi tanpa kartu; ustadz masih bisa mengubah kartu setelah terkirim.

### Requirement: Kartu menyimpan salinan bentuk benar
Kartu SHALL menyimpan salinan bentuk benar dan konteks saat dibuat, sehingga perubahan teks halaman tidak mengubah kartu lama.

### Requirement: Jalur cadangan untuk kata tanpa harakat
Kartu untuk kata tanpa bentuk benar SHALL tetap terbentuk; peserta menyusun bentuk benar dengan tombol harakat dan ustadz menyetujui atau membetulkan; hasil yang disetujui mengisi lapis berharakat halaman; kartu baru dapat dilatih setelah disetujui.

### Requirement: Akses suara dan rekaman
Suara penjelasan dan catatan ustadz SHALL hanya terbaca oleh ustadz pemiliknya dan, setelah koreksi terkirim, peserta pemilik setoran; admin tanpa peran ustadz dan peserta lain tidak.

### Requirement: Buku Koreksi
Peserta SHALL melihat semua kartunya dan menyaringnya menurut kategori dan halaman, serta mendengar bacaannya dan penjelasan ustadz dari kartu.
