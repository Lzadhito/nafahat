# Design

1. **Server yang memutuskan isi lapis berharakat.** Klien tidak pernah mengirim harakat hasil pencocokan. Impor dan perbaikan rujukan dihitung ulang di Worker dari Tanzil; hanya status `cocok` (kunci ketat) yang mengisi lapis. `cocok-longgar` hanya disimpan sebagai usulan yang harus diterima manusia.
2. **Hanya gundul yang disimpan dari turath.** Harakat edisi turath untuk teks bukan ayat tidak disimpan (menunggu persetujuan ustadz atas edisinya). Pencocokan ulang memakai kunci gundul yang hasilnya sama dengan fase 0.
3. **Isian manusia.** Admin boleh mengisi harakat untuk kata bukan ayat, asalnya `admin` dan `disetujui = 0`; hanya ustadz yang menyetujui (atau membetulkan, yang langsung disetujui). Huruf harus sama dengan teks matn (hanya harakat yang boleh bertambah). Kata dari mushaf tidak bisa ditimpa. Perbaikan rujukan tidak menimpa isian manusia.
4. **Satu halaman = satu atau beberapa halaman web turath yang bersambung.** Kutipan ayat yang terpotong pergantian halaman (mis. hlm. 62–63) diimpor sekaligus.
5. **Nama surah** dibaca lewat `data/matn/nama-surah.json` (hanya nama yang sudah dipakai). Nama baru ditambahkan dari teks matn nyata; sebelum itu kutipan ditandai "rujukan bermasalah" dan admin mengisi rujukan numerik `surah:dari-sampai`. Tidak ada nama surah yang diisi dari ingatan.
6. **Peserta hanya melihat halaman berstatus siap**, dengan bentuk `{id, gundul}` per kata. Uji memastikan tidak ada harakat di jawaban peserta.

## Risiko
- turath.io bisa memblokir Cloudflare Worker: ada jalur menempel HTML halaman (`html` pada POST).
- Format HTML turath bisa berubah: pembaca memberi galat jelas bila `<article class="paper">` tak ditemukan.
