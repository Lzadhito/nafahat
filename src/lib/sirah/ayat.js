// Ayat yang dikutip satu adegan: rentangnya, kata-katanya, dan jalur ke Tafsir. Teks, terjemahan, dan tafsirnya dari
// public/tilawah; tidak ada yang ditulis di sini selain arti tiga kata di bawah.
import { t } from '../../bahasa/index.js'
import { cocok, jalurPilihan } from '../tilawah/isi.js'

/** Rentang ayat satu kutipan ({surah, ayat: 9 atau "1-5"}) sebagai { s, a, b }. */
export const rentangAyat = (y) => { const [a, b = a] = String(y.ayat).split('-').map(Number); return { s: y.surah, a, b } }

/** Surat tafsir yang memuat ayat pertama kutipan itu. */
export const suratAyat = (data, r) => cocok(data.surat, r)[0]

// Arti per kata yang tidak sejalan dengan tafsirnya di ayat ini; diganti menurut kata Al-Mukhtashar.
const ARTI = { '74:5:1': t('dan berhala-berhala'), '41:13:5': t('azab'), '41:13:7': t('azab'), '81:9:1': t('karena (dosa) apa') }

/** Kata tanpa tanda waqaf, untuk ditampilkan sendiri atau dibandingkan. */
export const tanpaWaqaf = (x) => x.replace(/[\u06D6-\u06DC]/g, '')
const HURUF = /[\u0621-\u064A\u0671]/
/** Kata-kata satu ayat, tanpa tanda yang berdiri sendiri. */
export const pecah = (ar) => ar.split(/\s+/).filter((k) => HURUF.test(k))

/**
 * Kata-kata satu ayat, bernomor seperti data per kata: [{ ar, lokasi, arti?, dikutip }].
 * `potongan` = teks yang dikutip adegan bila hanya sebagian ayat; kata di dalamnya ditandai `dikutip`.
 */
export function kataAyat(s, a, ar, potongan) {
  const kata = pecah(ar), kutip = potongan ? pecah(potongan).map(tanpaWaqaf) : []
  const awal = kutip.length ? kata.findIndex((_, i) => kutip.every((k, j) => kata[i + j] && tanpaWaqaf(kata[i + j]) === k)) : -1
  return kata.map((k, i) => {
    const lokasi = `${s}:${a}:${i + 1}`
    return { ar: k, lokasi, ...(ARTI[lokasi] && { arti: ARTI[lokasi] }), dikutip: awal >= 0 && i >= awal && i < awal + kutip.length }
  })
}

/** Jalur ke surat tafsir yang mengingat adegan asalnya: /tilawah/96/1-5/1/wahyu-2-3. */
export const jalurTafsir = (r, x, id, no, hal) => `${jalurPilihan(r)}/${x.a}/${id}-${no}-${hal}`
/** Adegan asal pada jalur itu sebagai jalur sirah, atau null. */
export const adeganAsal = (j) => { const m = j.match(/^\/tilawah\/[^/]+\/[^/]+\/\d+\/([a-z]+)-(\d+)-(\d+)$/); return m ? `/sirah/${m[1]}/${m[2]}/${m[3]}` : null }
