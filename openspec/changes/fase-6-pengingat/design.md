# Design

- **Kanal terpisah**: `perluPengingat*` dan `isiPesan` tidak tahu cara pengiriman. Menambah Web Push nanti hanya menambah kanal yang membaca tabel `pesan`.
- **Zona waktu**: jam ingat dibandingkan dengan jam lokal peserta pada saat cron berjalan; kunci `latihan:<orang>:<tanggal lokal>` menjamin satu pesan per hari. Diuji pada 10.30 UTC (WIB 17.30 belum, Korea 19.30 sudah).
- **Idempoten**: cron aman berjalan berulang; `INSERT OR IGNORE` pada kunci unik.
- **Privasi**: isi pesan tidak memuat kata, kategori, atau token; hanya admin membaca kotak keluar dan ukuran; ukuran berupa hitungan.
- **Masa simpan**: hanya audio yang dihapus (baris tetap, pemutaran mengembalikan 410); kartu tetap utuh.
- **Batas yang disengaja**: pengingat batas diasumsikan 24 jam sebelum batas dan sekali saja; admin masih mengirim manual sampai Web Push/WhatsApp API dipilih.
