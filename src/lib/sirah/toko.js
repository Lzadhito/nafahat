// Kemajuan Sirah: disimpan di perangkat dulu (tetap jalan saat luring), lalu disamakan dengan server.
import { createSignal } from 'solid-js'
import { api, saya } from '../../api.js'
import { jumlahUrut, perjalanan } from './isi.js'

const kunci = () => `nafahat-sirah-${saya()?.id ?? ''}`
const KOSONG = { selesai: [], tebak: {} }
const baca = () => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(kunci()) || '{}') } } catch { return KOSONG } }

const [keadaan, setKeadaan] = createSignal(KOSONG)
export { keadaan }
const simpan = (k) => { localStorage.setItem(kunci(), JSON.stringify(k)); setKeadaan(k) }
/** Banyaknya surat yang sudah disegel berurutan di satu perjalanan. */
export const terbuka = (id) => jumlahUrut(perjalanan(id).daftar, keadaan().selesai)

/** Surat yang baru saja disegel; dipakai peta untuk menggoreskan jalan sekali. */
let baru = null
export const ambilBaru = (id) => { const b = baru; baru = null; return b?.id === id ? b.no : null }

/** Tampilkan catatan perangkat dulu, lalu gabungkan dengan server. Gagal terhubung tidak mengganggu bacaan. */
export async function muatSirah() {
  setKeadaan(baca())
  try {
    let server = (await api('/api/sirah')).selesai
    const kurang = baca().selesai.filter((s) => !server.includes(s))
    if (kurang.length) server = (await api('/api/sirah', { method: 'POST', body: { selesai: kurang } })).selesai
    const k = baca()
    simpan({ ...k, selesai: [...new Set([...k.selesai, ...server])] })
  } catch { /* luring: dicoba lagi saat layar dibuka lagi */ }
}

export const simpanTebakan = (id, pilihan) => { const k = baca(); simpan({ ...k, tebak: { ...k.tebak, [id]: pilihan } }) }

/** Segel surat ke-`no` (mulai 1) di perjalanan `p`. */
export function segel(p, no) {
  const id = perjalanan(p).daftar[no - 1].id, k = baca()
  if (k.selesai.includes(id)) return
  simpan({ ...k, selesai: [...k.selesai, id] })
  baru = { id: p, no }
  api('/api/sirah', { method: 'POST', body: { selesai: [id] } }).catch(() => {})
}
