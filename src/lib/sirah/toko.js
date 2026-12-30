// Kemajuan Sirah: disimpan di perangkat dulu (tetap jalan saat luring), lalu disamakan dengan server bila punya akun.
import { createSignal } from 'solid-js'
import { api, saya } from '../../api.js'
import { hariIni } from '../belajar.js'
import { jumlahUrut, perjalanan } from './isi.js'

const kunci = () => `nafahat-sirah-${saya()?.id ?? ''}`
const KOSONG = { selesai: [], tebak: {}, catatan: {}, waktu: {}, ulang: {} }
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
  if (!saya()) return // tanpa akun: hanya di perangkat
  const milik = kunci()
  try {
    const r = await api('/api/sirah')
    if (kunci() !== milik) return // sudah keluar atau berganti akun selagi menunggu
    // Progres akun pernah diganti dari perangkat lain: simpanan lama di sini tidak dikirim balik.
    const versi = r.versi ?? null
    if ((baca().versi ?? null) !== versi) simpan({ ...baca(), selesai: r.selesai, waktu: r.waktu, ulang: r.ulang, versi })
    let server = r.selesai
    const kurang = baca().selesai.filter((s) => !server.includes(s))
    if (kurang.length) server = (await api('/api/sirah', { method: 'POST', body: { selesai: kurang } })).selesai
    if (kunci() !== milik) return
    const k = baca()
    // Jadwal "Ingat lagi": yang terakhir dijawab menang; yang lebih baru di perangkat dikirim.
    const ulang = { ...k.ulang }, kirim = []
    for (const [id, c] of Object.entries(r.ulang)) if (!(ulang[id]?.w >= c.w)) ulang[id] = c
    for (const [id, c] of Object.entries(ulang)) if (!(r.ulang[id]?.w >= c.w)) kirim.push({ surat: id, ...c })
    simpan({ ...k, selesai: [...new Set([...k.selesai, ...server])], waktu: { ...k.waktu, ...r.waktu }, ulang })
    if (kirim.length) await api('/api/sirah', { method: 'POST', body: { ulang: kirim } })
  } catch { /* luring: dicoba lagi saat layar dibuka lagi */ }
}

export const simpanTebakan = (id, pilihan) => { const k = baca(); simpan({ ...k, tebak: { ...k.tebak, [id]: pilihan } }) }

/** Simpan jawaban "Ingat lagi" untuk kisah `id`. */
export function simpanUlang(id, c) {
  const k = baca()
  simpan({ ...k, ulang: { ...k.ulang, [id]: c } })
  if (saya()) api('/api/sirah', { method: 'POST', body: { ulang: [{ surat: id, ...c }] } }).catch(() => {})
}

export const PANJANG_CATATAN = 300
/** Catatan pribadi "apa yang ingin kamu amalkan", hanya di perangkat. Teks kosong menghapusnya. */
export function simpanCatatan(id, teks) {
  const k = baca(), catatan = { ...k.catatan }
  if (teks.trim()) catatan[id] = teks.slice(0, PANJANG_CATATAN)
  else delete catatan[id]
  simpan({ ...k, catatan })
}

/** Segel surat ke-`no` (mulai 1) di perjalanan `p`. */
export function segel(p, no) {
  const id = perjalanan(p).daftar[no - 1].id, k = baca()
  if (k.selesai.includes(id)) return
  simpan({ ...k, selesai: [...k.selesai, id], hariSegel: hariIni(), waktu: { ...k.waktu, [id]: new Date().toISOString() } })
  baru = { id: p, no }
  if (saya()) api('/api/sirah', { method: 'POST', body: { selesai: [id] } }).catch(() => {})
}

/** Tandai satu momen "Sehari bersama sirah" sebagai dipahami. Tidak membuka kisah di petanya dan tidak dihitung "cukup hari ini". */
export function segelMomen(idSurat) {
  const id = `m-${idSurat}`, k = baca()
  if (k.selesai.includes(id)) return
  simpan({ ...k, selesai: [...k.selesai, id], waktu: { ...k.waktu, [id]: new Date().toISOString() } })
  if (saya()) api('/api/sirah', { method: 'POST', body: { selesai: [id] } }).catch(() => {})
}

/** Sudah ada kisah baru yang disegel hari ini (di perangkat ini). */
export const cukup = () => keadaan().hariSegel === hariIni()

/** Catatan yang dibuat tanpa akun: { selesai, tebak, catatan, waktu, ulang }. */
const KUNCI_TAMU = 'nafahat-sirah-'
export const sirahTamu = () => { try { return { ...KOSONG, ...JSON.parse(localStorage.getItem(KUNCI_TAMU) || '{}') } } catch { return KOSONG } }
/** Hapus catatan tanpa akun. Bila dipakai akun, tebakan dan catatannya (hanya ada di perangkat) ikut pindah; surat selesainya dimuat dari server. */
export function lepasSirahTamu(dipakai) {
  if (dipakai) {
    const k = baca(), tamu = sirahTamu()
    localStorage.setItem(kunci(), JSON.stringify({ ...k, tebak: { ...k.tebak, ...tamu.tebak }, catatan: { ...k.catatan, ...tamu.catatan }, hariSegel: tamu.hariSegel ?? k.hariSegel }))
  }
  localStorage.removeItem(KUNCI_TAMU)
}
