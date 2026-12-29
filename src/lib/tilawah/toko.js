// Pilihan ayat dan surat yang sudah dibuka: disimpan di perangkat dulu (tetap jalan saat luring), lalu disamakan dengan server.
import { createSignal } from 'solid-js'
import { api, saya } from '../../api.js'
import { berikut, cocok, idSurat } from './isi.js'
import { catatHari } from '../belajar.js'

const kunci = () => `nafahat-tilawah-${saya()?.id ?? ''}`
const KOSONG = { pilih: null, buka: [] }
const AWAL = { s: 1, a: 1, b: 7 }
const baca = () => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(kunci()) || '{}') } } catch { return KOSONG } }

const [keadaan, setKeadaan] = createSignal(KOSONG)
export const dibuka = () => keadaan().buka
export const pilihan = () => keadaan().pilih ?? AWAL
const simpan = (k) => { localStorage.setItem(kunci(), JSON.stringify(k)); setKeadaan(k) }
export const simpanPilihan = (pilih) => simpan({ ...baca(), pilih })

const surah = new Map()
/** Surat dan ayat satu surah. Hanya surah yang dibuka yang diunduh. */
export function muatSurah(s) {
  if (!surah.has(s)) {
    const janji = fetch(`/tilawah/${s}.json`).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      return r.json()
    })
    janji.catch(() => surah.delete(s))
    surah.set(s, janji)
  }
  return surah.get(s)
}

/** Bila semua surat pada pilihan terakhir sudah dibuka, maju ke ayat sesudahnya. */
async function majukan() {
  const { pilih, buka } = baca()
  const [s, a] = buka.at(-1)?.split(':').map(Number) ?? []
  const p = pilih ?? (s ? { s, a, b: a } : null) // perangkat baru: lanjut dari surat yang terakhir dibuka
  if (!p) return
  const kena = cocok((await muatSurah(p.s)).surat, p)
  if (!kena.every((x) => buka.includes(idSurat(p.s, x)))) return
  // Pembaca bisa sudah mengubah pilihan selagi surahnya diunduh.
  if (JSON.stringify(baca().pilih) === JSON.stringify(pilih)) simpanPilihan(berikut(pilih ?? { s, a: 1, b: 5 }, kena.at(-1).b))
}

/** Tampilkan catatan perangkat dulu, lalu gabungkan dengan server. Gagal terhubung tidak mengganggu bacaan. */
export async function muatTilawah({ maju = false } = {}) {
  setKeadaan(baca())
  if (maju && baca().pilih) await majukan().catch(() => {})
  if (!saya()) return // tanpa akun: hanya di perangkat
  const milik = kunci()
  try {
    const r = await api('/api/tilawah')
    if (kunci() !== milik) return // sudah keluar atau berganti akun selagi menunggu
    // Progres akun pernah diganti dari perangkat lain: simpanan lama di sini tidak dikirim balik.
    const versi = r.versi ?? null
    if ((baca().versi ?? null) !== versi) simpan({ ...baca(), buka: r.buka, versi })
    let server = r.buka
    const kurang = baca().buka.filter((x) => !server.includes(x))
    if (kurang.length) server = (await api('/api/tilawah', { method: 'POST', body: { buka: kurang } })).buka
    if (kunci() !== milik) return
    const k = baca()
    simpan({ ...k, buka: [...new Set([...server, ...k.buka])] })
    if (maju && !k.pilih) await majukan()
  } catch { /* luring: dicoba lagi saat layar dibuka lagi */ }
}

export function bukaSurat(id) {
  catatHari('tafsir') // membaca ulang juga dihitung
  const k = baca()
  if (k.buka.includes(id)) return
  simpan({ ...k, buka: [...k.buka, id], ...(!saya() && { waktu: { ...k.waktu, [id]: new Date().toISOString() } }) })
  if (saya()) api('/api/tilawah', { method: 'POST', body: { buka: [id] } }).catch(() => {})
}

/** Catatan yang dibuat tanpa akun: { pilih, buka, waktu }. */
const KUNCI_TAMU = 'nafahat-tilawah-'
export const tilawahTamu = () => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(KUNCI_TAMU) || '{}') } } catch { return KOSONG } }
/** Hapus catatan tanpa akun. Bila dipakai akun, pilihan ayatnya (hanya ada di perangkat) ikut pindah; surat yang dibuka dimuat dari server. */
export function lepasTilawahTamu(dipakai) {
  if (dipakai) localStorage.setItem(kunci(), JSON.stringify({ ...baca(), pilih: tilawahTamu().pilih ?? baca().pilih }))
  localStorage.removeItem(KUNCI_TAMU)
}
