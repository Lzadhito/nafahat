// Perjalanan tafsir: 30 juz mengikuti Tafsīr Ijmāliyy 30 Juz. Tiap juz berisi singgahan menurut urutan pembahasan bukunya.
// Menambah juz: tulis data/tafsir/juz<n>.json, lalu daftarkan di juz.js.
import { getJuzMeta } from 'quran-meta/hafs'
import ISI from './juz.js'
import { t } from '../../bahasa/index.js'
import { pecah } from '../sirah/ayat.js'
import { acakBerbenih, kocok } from '../mufradat/pelajaran.js'

export const MAKS_ULANG = 3 // soal lama sekali duduk [Asumsi]

/** 30 juz: { no, dari: [surah, ayat], sampai: [surah, ayat], daftar }. `daftar` kosong bila isinya belum ditulis. */
export const JUZ = Array.from({ length: 30 }, (_, i) => {
  const no = i + 1, { first, last } = getJuzMeta(no)
  return { no, dari: first, sampai: last, daftar: (ISI[no]?.singgahan ?? []).map((s, k) => ({ ...s, id: `j${no}-${k + 1}`, juz: no, no: k + 1 })) }
})
export const juz = (no) => JUZ.find((j) => j.no === Number(no) && j.daftar.length) ?? null
const SEMUA = new Map(JUZ.flatMap((j) => j.daftar).map((s) => [s.id, s]))
export const singgahan = (id) => SEMUA.get(id) ?? null

/** Banyaknya singgahan yang disegel berurutan dari awal juz; singgahan sesudahnya itulah yang terbuka. */
export const jumlahSegel = (no, buka) => { const d = juz(no)?.daftar ?? []; let n = 0; while (n < d.length && buka.includes(d[n].id)) n++; return n }

/** Juz yang diajak lanjut: yang terakhir disentuh bila belum selesai, atau yang belum selesai paling awal. Null bila semua yang tersedia selesai. */
export function juzBerikut(buka) {
  const belum = (j) => j && j.daftar.length && jumlahSegel(j.no, buka) < j.daftar.length
  const akhir = singgahan(buka.findLast((x) => SEMUA.has(x)))
  const j = akhir && juz(akhir.juz)
  return belum(j) ? j : JUZ.find(belum) ?? null
}

/** Pilihan jawaban sebagai { s, a, potong, kata }. `potong` = bagian terjemahan yang ditampilkan, `kata` = [awal, akhir] kata Arabnya. */
export const urai = (x) => { const o = typeof x === 'string' ? { ayat: x } : x, [s, a] = o.ayat.split(':').map(Number); return { s, a, potong: o.potong, kata: o.kata } }

/** Teks satu pilihan dari ayatnya ([Arab, terjemahan]): { ar, arti }. Ayat panjang hanya bagiannya, dengan … di sisi yang dipotong. */
export function teksPilihan(p, [ar, arti]) {
  if (!p.potong) return { ar, arti }
  const kata = pecah(ar), [dari, sampai] = p.kata, awal = dari > 1 ? '… ' : '', akhir = sampai < kata.length ? ' …' : ''
  return { ar: awal + kata.slice(dari - 1, sampai).join(' ') + akhir, arti: awal + t(p.potong) + akhir }
}

/** Soal satu singgahan dengan pilihan teracak menurut benih. `jawab` pilihan = nomor aslinya di data. */
export const soalSinggahan = (s, benih = '') => ({
  id: s.id, kutip: s.soal.kutip, hlm: s.soal.hlm, benar: s.soal.benar,
  pilihan: kocok(s.soal.pilihan.map((x, i) => ({ ...urai(x), jawab: i })), acakBerbenih(`${benih}-${s.id}`)),
})

/** Singgahan tersegel yang soalnya jatuh tempo, terlama lewat dulu. Yang belum punya jadwal (perangkat baru) dianggap jatuh tempo. */
export const jatuhTempoTafsir = (buka, ulang, hariIni) =>
  buka.filter((id) => SEMUA.has(id)).map((id) => [id, ulang[id]?.j ?? '']).filter(([, j]) => j <= hariIni)
    .sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)).slice(0, MAKS_ULANG).map(([id]) => SEMUA.get(id))

/** Nomor surah yang dibutuhkan satu singgahan: ayat bacaannya dan ayat pilihan jawabannya. */
export const surahSinggahan = (s) => [...new Set([...s.soal.pilihan, ...s.bacaan.flat().filter((x) => typeof x === 'string')].map((x) => urai(x).s))]
