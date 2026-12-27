// Belajar per kata inti: kata gabungan (وَإِيَّاكَ) diurai menjadi imbuhan (وَ) dan kata inti, dan masing-masing
// menjadi satu satuan belajar. Uraian dan arti kata inti ditempelkan Worker pada tiap kata (`u`). Kata tanpa arti
// kata inti (huruf pembuka surah seperti الم) menjadi satu satuan utuh. Murni, supaya mudah diuji.
import { t } from '../../bahasa/index.js'
import { imbuhan, PELAKU } from './imbuhan.js'
import { kunciKata } from './kata.js'

/**
 * Bagian-bagian satu kata untuk ditampilkan: [{ar, arti, imbuhan, pelaku, pasif}] menurut urutan baca.
 * Kosong bila kata tidak punya uraian.
 */
export function bagianKata(k) {
  return (k?.u ?? []).map((b) => {
    if (b.k) { const i = imbuhan(b.k, b.ar); return { ar: i.ar.startsWith('ـ') ? i.ar : b.ar, arti: i.arti, imbuhan: true } }
    // Kata dasar yang artinya sudah "di…" tidak perlu keterangan pasif lagi.
    return { ar: b.ar ?? k.ar, arti: b.arti ?? null, imbuhan: false, pelaku: PELAKU[b.pelaku] ? t(PELAKU[b.pelaku]) : null, pasif: !!b.pasif && !/^di\p{L}/u.test(b.asal ?? b.arti ?? '') }
  })
}

/**
 * Satuan belajar dalam satu kata, menurut urutan baca. Kuncinya memakai lema atau kode imbuhan, bukan artinya,
 * supaya koreksi arti oleh ustadz tidak menghapus progres.
 */
export function satuanKata(surah, a, k) {
  const tempat = { a, p: k.p, lokasi: `${surah}:${a}:${k.p}` }
  const satuan = (k.u ?? []).flatMap((b, bagian) => {
    if (b.k) { const i = imbuhan(b.k, b.ar); return [{ ...tempat, satuan: true, imbuhan: true, bagian, ar: i.ar, arti: i.arti, kunci: `imbuhan|${i.kode}` }] }
    return b.arti ? [{ ...tempat, satuan: true, imbuhan: false, bagian, ar: b.dasar, arti: b.arti, ...(b.asal && { asal: b.asal }), kunci: `inti|${b.lema}` }] : []
  })
  return satuan.length || !k.arti ? satuan : [{ ...k, ...tempat, kunci: kunciKata(k) }]
}

/** Semua kemunculan satuan belajar di rentang ayat, urut mushaf. */
export function satuanSurah(data, dari = 1, sampai = Infinity) {
  return data.ayat.filter((ay) => ay.a >= dari && ay.a <= sampai).flatMap((ay) => ay.kata.flatMap((k) => satuanKata(data.surah, ay.a, k)))
}
