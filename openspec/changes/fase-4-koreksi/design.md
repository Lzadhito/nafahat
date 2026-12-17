# Design

1. **Server menyimpan draf.** Setiap ketukan/ubahan langsung dikirim; tidak ada tombol simpan. Status `draf` menyembunyikan koreksi dan suara ustadz dari peserta di sumber data (404/403 diuji).
2. **Posisi waktu dimundurkan di server** (`MUNDUR_MS = 5000`, [Asumsi]) dari waktu mentah yang dikirim klien, sehingga angka itu mudah diubah di satu tempat.
3. **Tanpa kartu ganda.** Mengetuk kata yang sudah ada di kartu koreksi itu mengembalikan kartu yang sama (`baru: false`). Penggabungan hanya dalam satu nomor dan satu kata hanya di satu kartu.
4. **Salinan bentuk benar.** Kartu menyimpan bentuk per kata saat dibuat (hanya dari lapis yang disetujui) beserta konteks (8 kata di kiri-kanan) sehingga perubahan teks halaman tidak mengubah kartu lama.
5. **Jalur cadangan.** Peserta mengusulkan bentuk (harus memuat harakat dan huruf sama dengan matn); status `menunggu`; ustadz menyetujui atau membetulkan; kata yang kosong di halaman diisi (asal `peserta`, disetujui) untuk pemakaian berikutnya. Kartu baru berstatus `lengkap` (siap dilatih) setelah disetujui.
6. **Pemutar** memakai `<audio>` dengan sumber blob dari fetch bertoken; rekaman multi-bagian (cara A) dipetakan lewat durasi bagian. "Bacaanmu" memutar potongan ±12 detik; hilang bila audio sudah dihapus.
7. **Tata letak satu tangan:** pemutar melekat di atas, panel kartu di bawah (maks 45% tinggi layar), jarak bawah halaman cukup supaya kata terakhir tetap terjangkau (ditemukan lewat uji alur).
8. **Waktu kerja ustadz** dicatat lewat detak tiap 15 detik saat layar terlihat (`detik_aktif`) untuk ukuran keberhasilan fase 6.

## Risiko
- Penilaian "lebih ringan daripada WhatsApp" hanya bisa diberikan ustadz di HP asli dengan setoran Dito (gerbang 4); bila gagal, berhenti dan bahas ulang.
