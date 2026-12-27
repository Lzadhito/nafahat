// Belajar per kata inti: kata gabungan (وَإِيَّاكَ) diurai menjadi imbuhan (وَ) dan kata inti, dan masing-masing
// menjadi satu satuan belajar. Berlaku untuk surah yang arti kata intinya sudah tersedia di data/mufradat/inti.json;
// surah lain tetap per kata utuh, dengan uraian sebagai keterangan. Murni, supaya mudah diuji.
import INTI from '../../../data/mufradat/inti.json' with { type: 'json' }
import { imbuhan, PELAKU } from './imbuhan.js'
import { kunciKata } from './kata.js'

// Kunci di inti.json berbentuk NFC; urutan harakat di sumber tidak selalu begitu (tasydid sebelum fathah).
const artiInti = (surah, lema) => INTI.surah[surah]?.kata[(lema ?? '').normalize('NFC')] ?? null

/** Nomor pelajaran per kata inti mulai dari 101, supaya tidak tertukar dengan pelajaran kata utuh yang sudah selesai. */
export const NOMOR_AWAL = 101

/** Surah ini dipelajari per kata inti? (arti tersedia dan server mengirim uraian katanya) */
export const perInti = (data) => !!INTI.surah[data.surah] && data.ayat.some((a) => a.kata.some((k) => k.u))
export const adaInti = (surah) => !!INTI.surah[surah]

/**
 * Bagian-bagian satu kata untuk ditampilkan: [{ar, arti, imbuhan, pelaku}] menurut urutan baca. `arti` kata inti
 * hanya ada di surah yang artinya tersedia. Kosong bila kata tidak punya uraian.
 */
export function bagianKata(surah, k) {
  return (k?.u ?? []).map((b) => {
    if (b.k) { const i = imbuhan(b.k, b.ar); return { ar: i.ar.startsWith('ـ') ? i.ar : b.ar, arti: i.arti, imbuhan: true } }
    return { ar: b.ar, arti: artiInti(surah, b.lema)?.arti ?? null, imbuhan: false, pelaku: PELAKU[b.pelaku] ?? null }
  })
}

/** Satuan belajar dalam satu kata, menurut urutan baca. */
function satuanKata(data, a, k) {
  const dasar = { a, p: k.p, lokasi: `${data.surah}:${a}:${k.p}` }
  return (k.u ?? []).flatMap((b, bagian) => {
    const isi = b.k ? imbuhan(b.k, b.ar) : artiInti(data.surah, b.lema) && { ar: b.lema, ...artiInti(data.surah, b.lema) }
    if (!isi) return []
    const s = { ...dasar, satuan: true, imbuhan: !!b.k, bagian, ar: isi.ar, arti: isi.arti }
    return [{ ...s, kunci: kunciKata(s) }]
  })
}

/** Semua kemunculan satuan belajar di rentang ayat, urut mushaf. */
export function satuanSurah(data, dari = 1, sampai = Infinity) {
  return data.ayat.filter((ay) => ay.a >= dari && ay.a <= sampai).flatMap((ay) => ay.kata.flatMap((k) => satuanKata(data, ay.a, k)))
}

/** Satuan belajar pada satu kata (untuk menentukan kata mana yang sudah dipahami di mushaf). */
export const satuanDi = (data, a, k) => satuanKata(data, a, k)
