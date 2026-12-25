# Proposal

## Why

Murid menunggu ustadz untuk mengetahui kesalahan yang sebagian bisa ia temukan sendiri, dan ustadz memeriksa setiap kata dari nol. Dito menyetujui (25 Des 2026) harakat dibuka untuk murid setelah membaca.

## What Changes

- Murid menandai kata yang ragu saat membaca halaman setorannya.
- Sesudah setoran terkirim, murid membuka harakat, mendengar rekamannya, dan menandai kata yang meleset.
- Ustadz melihat kedua tanda di layar koreksi. Tanda murid tidak menjadi kartu; ustadz tetap yang memutuskan.
- Rekaman yang dikirim sesudah murid pernah melihat harakat halaman itu diberi keterangan untuk ustadz.

## Capabilities

### New Capabilities
- `cek-sendiri`: pemeriksaan bacaan oleh murid sesudah setoran.

## Impact

Mengubah aturan privasi awal (lapis berharakat hanya di kartu milik peserta). Migrasi `0011_cek_bacaan.sql`. Di luar cakupan: baca bebas per judul dan harakat kalimat penulis (menunggu persetujuan ustadz atas edisinya).
