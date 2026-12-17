// Indeks teks Tanzil "simple" (array 6236 ayat berurutan) ke surah:ayat.
import { nfc, pecahKata } from './kunci.js'

/**
 * @param {string[]} ayatBerurutan isi content.json Tanzil simple
 * @param {number[]} jumlahAyat jumlah ayat per surah (114 angka)
 */
export function buatMushaf(ayatBerurutan, jumlahAyat) {
  const total = jumlahAyat.reduce((a, b) => a + b, 0)
  if (ayatBerurutan.length !== total) throw new Error(`Berkas mushaf berisi ${ayatBerurutan.length} ayat, seharusnya ${total}.`)
  const awal = []
  let i = 0
  for (const n of jumlahAyat) { awal.push(i); i += n }
  const ayat = (surah, nomor) => {
    if (surah < 1 || surah > 114 || nomor < 1 || nomor > jumlahAyat[surah - 1]) return null
    return nfc(ayatBerurutan[awal[surah - 1] + nomor - 1])
  }
  /** Kata-kata ayat dari..sampai, tanpa tanda waqaf, beserta posisinya. */
  const kata = (surah, dari, sampai = dari) => {
    const hasil = []
    for (let a = dari; a <= sampai; a++) {
      const teks = ayat(surah, a)
      if (teks == null) return null
      pecahKata(teks).forEach((k, idx) => hasil.push({ teks: k, surah, ayat: a, kata: idx + 1 }))
    }
    return hasil
  }
  return { ayat, kata }
}
