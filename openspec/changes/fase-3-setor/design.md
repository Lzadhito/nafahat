# Design

1. **Pekan = Kamis sampai Rabu**, dihitung dari tanggal WIB (`kamisPekan`). Penugasan unik per (pekan, peserta): menyimpan ulang mengganti halaman, bukan menggandakan; tidak bisa diganti bila sudah ada setoran.
2. **Batas setor** disimpan sebagai instan UTC. Bawaan [Asumsi] Jumat 23.59 WIB (`batasBawaan`); peserta Korea melihat Sabtu 01.59 KST lewat `tampilLokal`. Setoran sesudah batas diterima dengan `telat`.
3. **Rekaman dan setoran dipisah.** Unggah (fase 0) tidak tahu soal penugasan; `POST /api/setoran` menautkan rekaman utuh milik sendiri ke penugasan milik sendiri. Klien menghapus salinan di HP hanya setelah unggah utuh dan penautan berhasil; bila penautan gagal rekaman tetap ada dan dicoba lagi (unggah idempoten).
4. **Penggantian** hanya selama status `sudah-setor`; rekaman lama dihapus (audio dan metadata). Setelah ustadz mulai mengoreksi, ditolak 409.
5. **Admin** melihat papan status tanpa `rekaman_id` dan tanpa jalan ke audio.
6. **Beranda** memakai daftar pengumpul tindakan di Worker supaya urutan prioritas diuji di server dan fase berikutnya hanya menambah pengumpul.

## Risiko
- Cara rekam bawaan B (MP3 di browser) belum dikonfirmasi di HP asli (gerbang fase 0 a); konstanta `CARA_BAWAAN` mudah diganti.
