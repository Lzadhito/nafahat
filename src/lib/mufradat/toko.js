// Data mufradat di perangkat: cache surah (Cache API, supaya bisa luring), ringkasan progres, antrean kiriman.
import { createSignal } from 'solid-js'
import { bahasa, teksGalat } from '../../bahasa/index.js'
import { api, kirim } from '../../api.js'
import { istiqamah, jadwalSesudah, lulusPenempatan, xpUntuk, ATURAN_MUFRADAT } from './jadwal.js'
import { AL_FATIHAH } from './jalur.js'
import { tanggalLokal } from '../waktu.js'

// Naikkan EJAAN bila isi data surah dari server berubah: cache perangkat dan cache HTTP lama tidak dipakai lagi.
const EJAAN = 3 // 3: kata disertai uraian imbuhan + kata inti
const CACHE = `nafahat-mufradat-v${EJAAN}`
if (typeof caches !== 'undefined') for (let v = 1; v < EJAAN; v++) caches.delete(`nafahat-mufradat-v${v}`).catch(() => {})
// Arti kata menurut bahasa tampilan; bahasa Indonesia memakai alamat lama supaya cache yang ada tetap berlaku.
const BAHASA = bahasa === 'id' ? '' : `b=${bahasa}`
const memori = new Map()

/** Data satu surah (kata, arti per kata, terjemahan). Memori → Cache API → server. */
export async function muatSurah(n) {
  if (memori.has(n)) return memori.get(n)
  const url = `/api/mufradat/surah/${n}?e=${EJAAN}${BAHASA && `&${BAHASA}`}`
  const tembolok = typeof caches !== 'undefined' ? await caches.open(CACHE).catch(() => null) : null
  let r = await tembolok?.match(url)
  if (!r) {
    r = await kirim(url)
    if (!r.ok) throw new Error(teksGalat(await r.json().catch(() => null), r.status))
    await tembolok?.put(url, r.clone()).catch(() => {})
  }
  const d = await r.json()
  memori.set(n, d)
  return d
}

const kartu = new Map()
/** Isi Kartu Kata (akar, contoh di ayat lain) untuk satu lokasi kata. */
export async function muatKartu(lokasi) {
  if (!kartu.has(lokasi)) {
    const k = await api(`/api/mufradat/kartu/${lokasi}?${BAHASA}`)
    if (k.kurang) return k // contoh belum lengkap karena sumber gagal: jangan disimpan
    kartu.set(lokasi, k)
  }
  return kartu.get(lokasi)
}
// Kutipan tafsir pembeda kata mirip hanya ada dalam bahasa Indonesia.
export const muatMirip = async (kata) => (bahasa !== 'id' ? [] : await api(`/api/mufradat/mirip?kata=${kata.map((k) => k.lokasi).join(',')}`)).pasangan
export const muatBonus = async (kata) => (await api(`/api/mufradat/bonus?kata=${kata.map((k) => k.lokasi).join(',')}&${BAHASA}`)).bonus

export const [ringkasan, setRingkasan] = createSignal(null)
export const muatRingkasan = async () => { const r = await api('/api/mufradat/saya'); setRingkasan(r); return r }
export const simpanProfil = async (isi) => setRingkasan(await api('/api/mufradat/profil', { method: 'PUT', body: isi }))

const KUNCI = 'nafahat-antrean-mufradat'
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || '[]') } catch { return [] } }
const tulis = (a) => localStorage.setItem(KUNCI, JSON.stringify(a))
export const jumlahTertunda = () => baca().length

/** Terapkan hasil ke ringkasan lokal segera (supaya jalan tetap bergerak saat luring). */
function terapkanLokal(r, x, zona) {
  const hariIni = tanggalLokal(Date.now(), zona)
  const kata = { ...r.kata }
  // Tes penempatan: kata dan status tuntas hanya berlaku bila lulus (sama dengan aturan server).
  const tes = x.jenis === 'penempatan'
  const lulus = tes && lulusPenempatan(x.kata)
  const bagianTuntas = tes ? (lulus ? AL_FATIHAH.id : null) : x.bagian_tuntas
  for (const k of tes && !lulus ? [] : x.kata) {
    kata[k.kunci] = { ...jadwalSesudah(kata[k.kunci], k.benar, hariIni), w: x.waktu, l: kata[k.kunci]?.l ?? k.lokasi }
  }
  const xp = r.xp_hari_ini + xpUntuk(x.jenis, x.kata.some((k) => !k.benar))
  return {
    ...r, kata, xp_hari_ini: xp,
    pahami: { ...r.pahami, ...Object.fromEntries((x.pahami ?? []).map((s) => [s.id, jadwalSesudah(r.pahami?.[s.id], s.benar, hariIni)])) },
    istiqamah: Math.max(r.istiqamah, istiqamah([hariIni], hariIni)),
    selesai: x.pelajaran ? [...new Set([...r.selesai, x.pelajaran])] : r.selesai,
    tuntas: bagianTuntas ? [...new Set([...r.tuntas, bagianTuntas])] : r.tuntas,
    penempatan: tes ? { benar: x.kata.filter((k) => k.benar).length, jumlah: x.kata.length, waktu: x.waktu } : r.penempatan,
  }
}

/** Simpan hasil pelajaran/murajaah: antre di perangkat, terapkan lokal, lalu kirim. Mengembalikan XP yang didapat. */
export function catatSelesai(isi, zona) {
  const x = { kunci: crypto.randomUUID().replace(/-/g, ''), waktu: new Date().toISOString(), ...isi }
  tulis([...baca(), x])
  if (ringkasan()) setRingkasan(terapkanLokal(ringkasan(), x, zona))
  kirimTertunda()
  return xpUntuk(x.jenis, x.kata.some((k) => !k.benar))
}

let berjalan = null
export function kirimTertunda() {
  if (berjalan) return berjalan
  const tugas = (async () => {
    const daftar = baca()
    if (!daftar.length) return 0
    try {
      const r = await api('/api/mufradat/selesai', { method: 'POST', body: { daftar } })
      const beres = new Set(r.hasil.map((h) => h.kunci))
      const sisa = baca().filter((j) => !beres.has(j.kunci))
      tulis(sisa)
      if (!sisa.length) setRingkasan(r.ringkasan)
      return daftar.length
    } catch { return 0 }
  })()
  berjalan = tugas
  tugas.finally(() => { if (berjalan === tugas) berjalan = null })
  return tugas
}

