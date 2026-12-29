# Proposal: Belajar tanpa akun

## Why

Orang harus masuk dengan Google sebelum bisa mencoba apa pun. Radhiyya ingin masuk menjadi pilihan: belajar dulu, akun belakangan, tanpa kehilangan progres.

## What Changes

- Mufradat dan Sirah terbuka tanpa akun; progresnya disimpan di perangkat (localStorage).
- Saat masuk, progres perangkat dipindahkan ke akun yang masih kosong.
- Bila akun sudah berisi, orangnya memilih progres akun atau progres perangkat sesudah melihat pratinjau keduanya.
- Isi kata (`/api/mufradat/surah`, `kartu`, `mirip`) terbuka tanpa sesi.

## Out of scope

- Menggabungkan kedua progres.
- Kelas matn dan akun tetap butuh masuk; Tilawah tetap hanya tampil untuk ustadz dan admin.
