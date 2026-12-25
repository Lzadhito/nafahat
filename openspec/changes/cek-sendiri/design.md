# Design

1. **Kunci di server.** `POST /api/penugasan/:id/cek/buka` menolak selama setoran belum ada. `GET /api/matn/halaman/:id` untuk peserta tetap gundul.
2. **Harakat yang tampil** hanya `berharakat` dengan `disetujui = 1`. Bila ustadz kelak menyetujui edisi untuk kalimat penulis, layar ini ikut menampilkannya tanpa perubahan.
3. **Tanda ragu terkunci saat harakat dibuka**, supaya tetap mencerminkan bacaan gundul. Tanda meleset bisa diubah sampai koreksi terkirim.
4. **Mengganti rekaman** menghapus tanda meleset (milik rekaman lama). `sesudah_harakat` juga berlaku bila halaman yang sama pernah dibuka di pekan lain.
5. **Akses:** pemilik penugasan dan ustadz (lewat layar koreksi). Admin dan peserta lain mendapat 404.
