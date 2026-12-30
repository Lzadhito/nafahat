// Halaman mushaf Madinah (604 halaman) yang dibaca sebelum tiap singgahan tafsir. Setiap halaman satu juz dibagikan ke
// singgahannya, jadi orang yang menyelesaikan semua singgahan membaca seluruh Al-Qur'an.
import { getPageMeta } from 'quran-meta/hafs'
import { jumlahAyat } from './isi.js'
import { juz, urai } from './perjalanan.js'

export const JUMLAH_HALAMAN = 604
export const MAKS_HALAMAN = 4 // halaman per singgahan [Asumsi]
const kunci = ([s, a]) => s * 1000 + a
const HALAMAN = Array.from({ length: JUMLAH_HALAMAN }, (_, i) => { const { first, last } = getPageMeta(i + 1); return { no: i + 1, dari: first, sampai: last } })

/** Id halaman di daftar bacaan yang tersimpan: "h1" sampai "h604". */
export const idHalaman = (no) => `h${no}`
export const jumlahDibaca = (buka) => buka.filter((x) => x.startsWith('h')).length

export const halamanAyat = (s, a) => HALAMAN.find((h) => kunci(h.sampai) >= kunci([s, a])).no

/** Ayat satu halaman, urut: [[surah, ayat], …]. */
export function ayatHalaman(no) {
  const { dari, sampai } = HALAMAN[no - 1], hasil = []
  for (let [s, a] = dari; kunci([s, a]) <= kunci(sampai);) { hasil.push([s, a]); if (a < jumlahAyat(s)) a++; else { s++; a = 1 } }
  return hasil
}

/**
 * Pembagian halaman satu juz (halaman yang dimulai di juz itu): halaman yang memuat ayat bacaan ikut singgahan pertamanya,
 * sisanya ikut singgahan dengan halaman terdekat. Yang kebanyakan dipindahkan ke singgahan yang paling sedikit bacaannya.
 * Singgahan yang tidak kebagian halaman ayatnya tetap membuka halaman ayat jawabannya, walau sudah dibaca.
 */
function bagi(j) {
  const milik = j.daftar.map((x) => new Set(x.bacaan.flat().filter((y) => typeof y === 'string').map((y) => { const { s, a } = urai(y); return halamanAyat(s, a) })))
  const semua = HALAMAN.filter((h) => kunci(h.dari) >= kunci(j.dari) && kunci(h.dari) <= kunci(j.sampai)).map((h) => h.no)
  const punya = new Map(semua.map((h) => [h, milik.findIndex((m) => m.has(h))]).filter(([, i]) => i >= 0))
  const hasil = j.daftar.map(() => [])
  for (const h of semua) {
    const dekat = [...punya.keys()].reduce((x, y) => (Math.abs(y - h) < Math.abs(x - h) ? y : x))
    hasil[punya.get(dekat)].push(h)
  }
  j.daftar.forEach((x, i) => { if (!hasil[i].some((h) => milik[i].has(h))) { const { s, a } = urai(x.soal.pilihan[x.soal.benar]); hasil[i].push(halamanAyat(s, a)) } })
  for (;;) {
    const i = hasil.findIndex((h) => h.length > MAKS_HALAMAN), tujuan = hasil.reduce((x, h, k) => (h.length < hasil[x].length ? k : x), 0)
    if (i < 0 || hasil[tujuan].length >= MAKS_HALAMAN) break
    const lebih = hasil[i].filter((h) => !milik[i].has(h))
    if (!lebih.length) break
    // Yang paling jauh dari halaman ayatnya pindah lebih dulu.
    const jarak = (h) => Math.min(...[...milik[i]].map((m) => Math.abs(m - h)))
    const h = lebih.reduce((x, y) => (jarak(y) > jarak(x) ? y : x))
    hasil[i].splice(hasil[i].indexOf(h), 1)
    hasil[tujuan].push(h)
  }
  return hasil.map((h) => h.sort((a, b) => a - b))
}
const BAGIAN = new Map()
/** Nomor halaman mushaf yang dibaca sebelum satu singgahan. */
export function halamanSinggahan(x) {
  if (!BAGIAN.has(x.juz)) BAGIAN.set(x.juz, bagi(juz(x.juz)))
  return BAGIAN.get(x.juz)[x.no - 1]
}
/** Nomor surah pada halaman-halaman itu. */
export const surahHalaman = (daftar) => [...new Set(daftar.flatMap((h) => ayatHalaman(h).map(([s]) => s)))]
