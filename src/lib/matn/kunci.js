// Normalisasi dan kunci pembanding kata Arab (design.md keputusan 8).

const HARAKAT = /[\u064B-\u0652]/g // tanwin, fathah, dammah, kasrah, shadda, sukun
const ALIF_KECIL = /\u0670/g
const TATWEEL = /\u0640/g
const TANDA_QURANI = /[\u06D6-\u06ED]/g // tanda waqaf, rub' al-hizb (۞), dll.
const BUKAN_HURUF = /[^\u0621-\u064A\u0671-\u06D3]/g

/** Normalisasi NFC. Semua teks lewat sini sebelum dibandingkan atau disimpan. */
export const nfc = (s) => s.normalize('NFC')

/** Hapus harakat (lapis gundul) tanpa membuang huruf atau tanda baca. */
export const gundul = (s) => nfc(s).replace(HARAKAT, '').replace(ALIF_KECIL, '')

/** Kunci ketat: tanpa harakat, alif kecil, tatweel, tanda Qur'ani, dan selain huruf. */
export function kunciKetat(kata) {
  return nfc(kata)
    .replace(HARAKAT, '')
    .replace(ALIF_KECIL, '')
    .replace(TATWEEL, '')
    .replace(TANDA_QURANI, '')
    .replace(BUKAN_HURUF, '')
}

/** Kunci longgar: kunci ketat + penyamaan bentuk hamzah pada alif, ى/ي, ة/ه. */
export function kunciLonggar(kata) {
  return kunciKetat(kata)
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
}

/** Pecah teks menjadi kata; token yang kuncinya kosong (tanda waqaf, ۞, tanda baca) dibuang. */
export function pecahKata(teks) {
  return nfc(teks)
    .split(/\s+/)
    .filter((t) => kunciKetat(t) !== '')
}
