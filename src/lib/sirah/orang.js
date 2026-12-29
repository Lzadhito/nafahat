// Nama yang bisa diketuk di adegan sirah, dan baris tahun di bawah judul kisah.
import { terjemahkan } from '../../bahasa/index.js'
import ORANG_JSON from '../../../data/sirah/orang.json' with { type: 'json' }
import WAKTU_JSON from '../../../data/sirah/waktu.json' with { type: 'json' }
import { PERJALANAN } from './isi.js'

/** Satu nama boleh punya beberapa padanan di bahasa lain, dipisah "|". */
export const ORANG = terjemahkan(ORANG_JSON.orang).map((o) => ({ ...o, cari: o.cari.flatMap((c) => c.split('|')) }))
const WAKTU = terjemahkan(WAKTU_JSON.waktu)

const KISAH = new Map(PERJALANAN.flatMap((p) => p.daftar.map((s, i) => [s.id, { nama: s.nama, jalur: `/sirah/${p.id}/${i + 1}` }])))

/** Keterangan waktu untuk adegan ke-`no` (mulai 1) dari satu kisah. */
export const waktu = (kisah, no) => WAKTU[kisah]?.adegan?.[no] ?? WAKTU[kisah]

const lolos = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Pecah teks satu adegan: potongan biasa (string) dan nama ({ orang, teks }). Hanya sebutan pertama tiap orang yang ditandai. */
export function tandai(teks, kisah, no) {
  const calon = ORANG.filter((o) => o.di[kisah]?.includes(no))
  const nama = calon.flatMap((o) => o.cari.map((c) => [c, o])).sort((a, b) => b[0].length - a[0].length)
  if (!nama.length) return [teks]
  const siapa = new Map(nama)
  const pola = new RegExp(`(?<![\\p{L}’])(${nama.map(([c]) => lolos(c)).join('|')})(?!\\p{L})`, 'gu')
  const hasil = [], sudah = new Set()
  let akhir = 0
  for (const m of teks.matchAll(pola)) {
    const orang = siapa.get(m[0])
    if (sudah.has(orang.id)) continue
    sudah.add(orang.id)
    hasil.push(teks.slice(akhir, m.index), { orang, teks: m[0] })
    akhir = m.index + m[0].length
  }
  return [...hasil, teks.slice(akhir)].filter((x) => x !== '')
}

/**
 * Isi kartu tanpa membocorkan kisah yang belum dibuka: hanya kisah yang sudah disegel dan yang sedang dibaca yang disebut,
 * dan kelanjutan hidupnya (`kelak`) baru tampil setelah semua kisahnya disegel.
 */
export function kartu(orang, selesai, kisah) {
  const semua = Object.keys(orang.di)
  const tampil = semua.filter((id) => id === kisah || selesai.includes(id))
  return {
    kisah: tampil.map((id) => ({ id, ...KISAH.get(id), dibaca: id === kisah })),
    sisa: semua.length - tampil.length,
    kelak: semua.every((id) => selesai.includes(id)) ? orang.kelak : undefined,
  }
}
