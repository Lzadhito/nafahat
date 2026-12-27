// Normalisasi kata Arab dan artinya.

/** Kerangka huruf (tanpa harakat, tanda waqaf, tatwil; alif disatukan) untuk membandingkan kata. */
export function kerangka(ar) {
  return String(ar ?? '')
    .normalize('NFC')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, '')
}

// Teks Quran Foundation menulis mim kecil di kata bertanwin (tanda idgham/ikhfa dan iqlab) dan nun iqlab. Font KFGQPC Hafs
// menggambarnya sebagai huruf mim, padahal untuk belajar arti kata tanda itu tidak perlu, jadi dibuang.
const TANWIN_BERURUTAN = { '\u064B\u06ED': '\u0657', '\u064C\u06ED': '\u065E', '\u064D\u06E2': '\u0656' } // punya kode sendiri di font

/** Teks kata Quran Foundation untuk layar Mufradat: tanpa mim kecil; huruf dan harakat lainnya tetap. */
export const ejaanMufradat = (ar) => String(ar ?? '')
  .replace(/([\u064B-\u064D])(\u0651?)([\u06E2\u06ED])/g, (_, tanwin, tasydid, mim) => (TANWIN_BERURUTAN[tanwin + mim] ?? tanwin) + tasydid)
  .replace(/[\u06E2\u06ED]/g, '')

/** Arti dirapikan untuk perbandingan: huruf kecil, tanpa tanda baca. */
export const rapiArti = (s) => String(s ?? '').toLocaleLowerCase('id').normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

/**
 * Satuan ingatan: kerangka huruf + arti. Kata yang sama dengan arti berbeda (menurut konteks) dihitung terpisah,
 * karena yang dilatih adalah artinya. Di bahasa lain `asal` menyimpan arti Indonesianya, supaya progres sama di semua bahasa.
 */
export const kunciKata = (k) => `${kerangka(k.ar)}|${rapiArti(k.asal ?? k.arti)}`

/** Makna-makna dalam satu arti ("hari; masa"), dirapikan. Dua arti yang berbagi makna tidak boleh menjadi pilihan di satu soal. */
export const maknaArti = (arti) => String(arti ?? '').split(/[/;]/).map(rapiArti).filter(Boolean)
/** Semua makna satu kata, termasuk arti Indonesianya bila `arti` berbahasa lain. */
export const maknaKata = (k) => (k.asal ? [...maknaArti(k.arti), ...maknaArti(k.asal)] : maknaArti(k.arti))

/** URL audio per kata dari CDN Quran Foundation. */
export const audioKata = (lokasi) => {
  const [s, a, w] = lokasi.split(':').map((x) => String(x).padStart(3, '0'))
  return `https://audio.qurancdn.com/wbw/${s}_${a}_${w}.mp3`
}
