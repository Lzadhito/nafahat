# Proposal

## Why

Fase 4 (F4, F5), layar terpenting dan penentu produk: ustadz mendengar bacaan sambil mengetuk kata yang salah; tiap ketukan menjadi kartu koreksi yang dilatih peserta. Bila ustadz menilainya tidak lebih ringan daripada WhatsApp, rancangan dibahas ulang (gerbang fase 4).

## What Changes

- Koreksi per setoran dengan draf yang tersimpan di server setiap perubahan; peserta baru melihat setelah "Kirim koreksi"; ustadz masih bisa mengubah dan menambah kartu setelahnya.
- Kartu dari satu ketukan (tanpa langkah wajib lain) dengan salinan bentuk benar, konteks, posisi waktu (dimundurkan 5 detik), kategori satu ketuk, suara penjelasan, teks, dan "yang dibaca"; gabung beberapa kata; ketuk kata bertanda membuka kartunya; batalkan salah ketuk; catatan umum teks/suara.
- Jalur cadangan untuk kata tanpa harakat: peserta menyusun bentuk benar dengan tombol harakat per huruf; ustadz menyetujui/membetulkan; hasilnya mengisi lapis berharakat halaman.
- Layar: Antrean ustadz, Koreksi ustadz (pemutar menempel di atas), Hasil koreksi dan Buku Koreksi (saring kategori dan halaman) untuk peserta.
- Aturan akses suara ustadz: terbaca peserta pemilik setoran hanya setelah koreksi terkirim.

## Capabilities

### New Capabilities
- `koreksi-kartu`

## Impact

Migrasi `0005_koreksi.sql`. Komponen baru: PemutarKoreksi, Kartu, Harakat (composer).
