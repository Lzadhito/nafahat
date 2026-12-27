// Normalisasi kata Arab dan pemeriksaan jawaban ketik.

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
 * karena yang dilatih adalah artinya.
 */
export const kunciKata = (k) => `${kerangka(k.ar)}|${rapiArti(k.arti)}`

/** Makna-makna dalam satu arti ("hari; masa"), dirapikan. Dua arti yang berbagi makna tidak boleh menjadi pilihan di satu soal. */
export const maknaArti = (arti) => String(arti ?? '').split(/[/;]/).map(rapiArti).filter(Boolean)

/**
 * Varian jawaban yang diterima dari satu glosa: utuh, tanpa isi kurung, dengan isi kurung, dan tiap pilihan yang dipisah / ; ,
 * Masing-masing juga tanpa "yang" di depan (yang sesat → sesat) dan tanpa kata ulang (gunung-gunung → gunung).
 */
export function variasiArti(arti) {
  const s = String(arti ?? '')
  const calon = new Set()
  for (const bentuk of [s, s.replace(/\([^)]*\)|\[[^\]]*\]/g, ' '), s.replace(/[()[\]]/g, ' ')]) {
    calon.add(rapiArti(bentuk))
    for (const p of bentuk.split(/[/;,]/)) calon.add(rapiArti(p))
  }
  for (const c of [...calon]) {
    const tanpaYang = c.replace(/^(?:orang(?: orang)? )?yang /, '')
    calon.add(tanpaYang)
    calon.add(tanpaYang.replace(/(?<!\p{L})(\p{L}{3,}) \1(?!\p{L})/gu, '$1'))
  }
  calon.delete('')
  return [...calon]
}

function jarakEdit(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

/** Jawaban ketik benar? Toleran huruf besar, tanda baca, isi kurung, dan satu salah ketik pada kata ≥ 5 huruf. */
export function cocokKetik(masukan, arti) {
  const m = rapiArti(masukan)
  if (!m) return false
  return variasiArti(arti).some((v) => v === m || (v.length >= 5 && jarakEdit(v, m) <= 1))
}

/** URL audio per kata dari CDN Quran Foundation. */
export const audioKata = (lokasi) => {
  const [s, a, w] = lokasi.split(':').map((x) => String(x).padStart(3, '0'))
  return `https://audio.qurancdn.com/wbw/${s}_${a}_${w}.mp3`
}
