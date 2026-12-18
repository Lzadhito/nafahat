// Aturan latihan harian (F6). Semua nilai [Asumsi] ada di satu tempat supaya mudah diubah kelas.
import { tambahHari } from './waktu.js'

export const ATURAN = {
  jarakHari: [1, 3, 7, 14, 30], // tingkat 1..5
  maksSesi: 10,                 // kartu per hari
  maksBaru: 5,                  // dari itu paling banyak kartu baru
}

/** "Ingat" naik satu tingkat (maksimal tingkat terakhir); "Lupa" kembali ke tingkat 1 (1 hari). Tingkat 0 = belum pernah. */
export const tingkatBerikut = (tingkat, hasil) => (hasil === 'ingat' ? Math.min(tingkat + 1, ATURAN.jarakHari.length) : 1)
export const jarakHari = (tingkat) => ATURAN.jarakHari[tingkat - 1]
/** Jatuh tempo (tanggal lokal) sesudah menjawab pada `tanggal` lokal. */
export const jatuhTempoBaru = (tanggal, tingkatSesudah) => tambahHari(tanggal, jarakHari(tingkatSesudah))

/**
 * Susun sesi hari ini.
 * Hari yang terlewat tidak menjadi utang: batas sesi tetap; kartu yang paling lama tertunda didahulukan.
 * @param {{id:string, tingkat:number|null, jatuh_tempo:string|null, dibuat:string}[]} kartu semua kartu milik peserta
 * @param {string} hariIni tanggal lokal
 * @param {{total:number, baru:number}} sudah yang sudah dijawab hari ini
 */
export function susunSesi(kartu, hariIni, sudah = { total: 0, baru: 0 }) {
  const kuota = Math.max(0, ATURAN.maksSesi - sudah.total)
  const kuotaBaru = Math.max(0, ATURAN.maksBaru - sudah.baru)
  const jatuh = kartu.filter((k) => k.jatuh_tempo && k.jatuh_tempo <= hariIni).sort((a, b) => a.jatuh_tempo.localeCompare(b.jatuh_tempo) || a.dibuat.localeCompare(b.dibuat))
  const baru = kartu.filter((k) => !k.jatuh_tempo).sort((a, b) => a.dibuat.localeCompare(b.dibuat))
  const sesi = jatuh.slice(0, kuota)
  const baruDipakai = baru.slice(0, Math.min(kuotaBaru, kuota - sesi.length))
  return [...sesi, ...baruDipakai].map((k) => ({ ...k, baru: !k.jatuh_tempo }))
}
