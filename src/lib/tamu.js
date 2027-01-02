// Belajar tanpa akun: progres mufradat disimpan di perangkat dengan bentuk yang sama seperti tabel server,
// supaya bisa dipindahkan apa adanya ke akun saat orangnya masuk. Fungsi murni; penyimpanannya di toko masing-masing.
import { ATURAN_MUFRADAT, istiqamah, jadwalSesudah, lulusPenempatan, xpUntuk } from './mufradat/jadwal.js'
import { AL_FATIHAH } from './mufradat/jalur.js'
import { tanggalLokal } from './waktu.js'

/** Zona tamu sama dengan zona bawaan akun baru, supaya tanggal belajarnya tidak bergeser saat dipindahkan. */
export const ZONA_TAMU = 'Asia/Jakarta'
export const TAMU_KOSONG = { profil: null, salat: null, kata: {}, riwayat: [], tuntas: {}, pahami: {} }

/** Catat satu pelajaran/murajaah/tes penempatan selesai. Aturannya sama dengan catatSelesai di worker/mufradat.js. */
export function catatTamu(k, x) {
  const tanggal = tanggalLokal(x.waktu, ZONA_TAMU)
  const tes = x.jenis === 'penempatan', lulus = tes && lulusPenempatan(x.kata)
  const bagian = tes ? (lulus ? AL_FATIHAH.id : null) : x.bagian_tuntas
  const kata = { ...k.kata }, pahami = { ...k.pahami }
  for (const q of tes && !lulus ? [] : x.kata) kata[q.kunci] = { ...jadwalSesudah(kata[q.kunci], q.benar, tanggal), w: x.waktu, l: kata[q.kunci]?.l ?? q.lokasi }
  for (const s of x.pahami ?? []) pahami[s.id] = { ...jadwalSesudah(pahami[s.id], s.benar, tanggal), w: x.waktu }
  return {
    ...k, kata, pahami,
    riwayat: [...k.riwayat, { kunci: x.kunci, waktu: x.waktu, tanggal, jenis: x.jenis, pelajaran: x.pelajaran ?? null, xp: xpUntuk(x.jenis, x.kata.some((q) => !q.benar)), benar: x.kata.filter((q) => q.benar).length, jumlah: x.kata.length }],
    tuntas: bagian && !k.tuntas[bagian] ? { ...k.tuntas, [bagian]: x.waktu } : k.tuntas,
  }
}

/** Ringkasan dengan bentuk yang sama seperti GET /api/mufradat/saya. */
export function ringkasanTamu(k, waktu = Date.now()) {
  const hariIni = tanggalLokal(waktu, ZONA_TAMU)
  const tes = k.riwayat.findLast((r) => r.jenis === 'penempatan')
  return {
    hari_ini: hariIni,
    profil: k.profil && { ...k.profil, target_xp: ATURAN_MUFRADAT.target[k.profil.target] },
    salat: k.salat,
    xp_hari_ini: k.riwayat.reduce((n, r) => n + (r.tanggal === hariIni ? r.xp : 0), 0),
    istiqamah: istiqamah(k.riwayat.map((r) => r.tanggal), hariIni),
    kata: k.kata,
    selesai: [...new Set(k.riwayat.filter((r) => r.jenis === 'pelajaran').map((r) => r.pelajaran))],
    tuntas: Object.keys(k.tuntas),
    pahami: Object.fromEntries(Object.entries(k.pahami).map(([id, { t, j }]) => [id, { t, j }])),
    penempatan: tes ? { benar: tes.benar, jumlah: tes.jumlah, waktu: tes.waktu } : null,
  }
}

/** Isi pratinjau saat memilih antara progres akun dan progres perangkat. Dipakai server dan perangkat agar angkanya sebanding. */
export const pratinjau = ({ ringkasan, sirah, tafsir, terakhir }) => ({
  kata: Object.keys(ringkasan.kata).length, pelajaran: ringkasan.selesai.length, tuntas: ringkasan.tuntas,
  istiqamah: ringkasan.istiqamah, sirah: sirah.filter((s) => !s.startsWith('m-')).length, tafsir: tafsir.filter((s) => !s.startsWith('p')).length, terakhir: terakhir ?? null,
})
