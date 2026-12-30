// Tilawah: ayat yang dipilih pembaca → surat tafsir yang mencakupnya. Tiap surah terbagi habis menjadi surat yang bersambung
// (public/tilawah/<surah>.json), jadi tidak ada ayat yang terlewat.
import SALAT from '../../../data/quest/salat.json' with { type: 'json' }
import KUANTITAS from '../../../data/quran/jumlah-ayat.json' with { type: 'json' }
import { t } from '../../bahasa/index.js'
import { singgahan } from './perjalanan.js'

export const jumlahAyat = (s) => KUANTITAS.jumlahAyat[s - 1]
export const rentang = (a, b) => (a === b ? `${a}` : `${a}–${b}`)
export const idSurat = (s, surat) => `${s}:${surat.a}`

/** Id bacaan tafsir: surat "surah:ayat pertama", singgahan juz "j<juz>-<nomor>", atau halaman mushaf "h<1-604>". Semuanya disimpan di daftar yang sama. */
export const idSah = (id) => {
  if (singgahan(id)) return true
  // Surah salat yang sudah dipahami: "p<nomor surah>".
  if (SALAT.surah.some((s) => id === `p${s}`)) return true
  const h = typeof id === 'string' && id.match(/^h([1-9]\d{0,2})$/)
  if (h) return Number(h[1]) <= 604
  const m = typeof id === 'string' && id.match(/^([1-9]\d{0,2}):([1-9]\d{0,2})$/)
  return Boolean(m) && Number(m[2]) <= (jumlahAyat(Number(m[1])) ?? 0)
}

/** Pilihan { s, a, b } dari jalur seperti "2", "6-10"; null bila di luar mushaf. */
export function bacaPilihan(s, ayat) {
  const m = `${s} ${ayat}`.match(/^(\d{1,3}) (\d{1,3})-(\d{1,3})$/)?.slice(1).map(Number)
  return m && m[1] >= 1 && m[1] <= m[2] && m[2] <= (jumlahAyat(m[0]) ?? 0) ? { s: m[0], a: m[1], b: m[2] } : null
}
export const jalurPilihan = (p) => `/tilawah/${p.s}/${p.a}-${p.b}`

/** Rapikan isian pembaca: di dalam surah, dan dari ≤ sampai. */
export function rapikan({ s, a, b }) {
  const batas = (v, d) => Math.min(jumlahAyat(s), Math.max(1, Math.round(Number(v)) || d))
  const x = batas(a, 1), y = batas(b, x)
  return { s, a: Math.min(x, y), b: Math.max(x, y) }
}

/** Surat yang menyentuh ayat pilihan, urut mushaf. */
export const cocok = (surat, p) => surat.filter((x) => x.a <= p.b && x.b >= p.a)
export const dipilih = (p, s, n) => s === p.s && n >= p.a && n <= p.b

/** Usulan berikutnya: tepat sesudah ayat `akhir`, sebanyak pilihan terakhir. Sesudah An-Nas kembali ke Al-Fatihah. */
export function berikut(p, akhir) {
  const lebar = p.b - p.a, habis = akhir >= jumlahAyat(p.s)
  const s = habis ? (p.s % 114) + 1 : p.s, a = habis ? 1 : akhir + 1
  return { s, a, b: Math.min(jumlahAyat(s), a + lebar) }
}

/** Ayat di luar pilihan yang ikut dibahas satu surat, sebagai teks; kosong bila tidak ada. */
export function tambahan(x, p, nama) {
  const r = (x.kait ?? []).map(([s, n]) => `${nama(s)} ${n}`)
  if (x.a < p.a) r.push(t('ayat {rentang}', { n: Math.min(x.b, p.a - 1) - x.a + 1, rentang: rentang(x.a, Math.min(x.b, p.a - 1)) }))
  if (x.b > p.b) r.push(t('ayat {rentang}', { n: x.b - Math.max(x.a, p.b + 1) + 1, rentang: rentang(Math.max(x.a, p.b + 1), x.b) }))
  return r.join(` ${t('dan')} `)
}

/** Semua ayat satu surat: yang terkait dari surah lain lebih dulu, lalu seluruh ayat kelompoknya. */
export const ayatSurat = (data, s, x) => [
  ...(x.kait ?? []),
  ...data.ayat.slice(x.a - 1, x.b).map((isi, i) => [s, x.a + i, ...isi]),
].map(([surah, n, ar, arti, tafsir]) => ({ s: surah, n, ar, arti, tafsir }))
