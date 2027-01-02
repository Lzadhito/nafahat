// Data mufradat di perangkat: cache surah (Cache API, supaya bisa luring), ringkasan progres, antrean kiriman,
// dan progres yang dibuat tanpa akun.
import { createSignal } from 'solid-js'
import { bahasa, teksGalat } from '../../bahasa/index.js'
import { api, kirim, saya } from '../../api.js'
import { catatTamu, ringkasanTamu, TAMU_KOSONG } from '../tamu.js'
import { istiqamah, jadwalSesudah, lulusPenempatan, xpUntuk, ATURAN_MUFRADAT } from './jadwal.js'
import { AL_FATIHAH } from './jalur.js'
import { tanggalLokal } from '../waktu.js'
import { catatHari } from '../belajar.js'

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
export const muatBonus = async (kata) => {
  const lokasi = kata.map((k) => k.lokasi)
  if (saya()) return (await api(`/api/mufradat/bonus?kata=${lokasi.join(',')}&${BAHASA}`)).bonus
  const dikenal = Object.entries(mufradatTamu().kata).map(([kunci, v]) => ({ kunci, lokasi: v.l }))
  return (await api(`/api/mufradat/bonus?${BAHASA}`, { method: 'POST', body: { kata: lokasi, dikenal } })).bonus
}

const KUNCI_TAMU = 'nafahat-mufradat-tamu'
/** Progres yang dibuat tanpa akun (bentuknya di lib/tamu.js). */
export const mufradatTamu = () => { try { return { ...TAMU_KOSONG, ...JSON.parse(localStorage.getItem(KUNCI_TAMU) || '{}') } } catch { return TAMU_KOSONG } }
export const lepasMufradatTamu = () => localStorage.removeItem(KUNCI_TAMU)
function simpanTamu(k) { localStorage.setItem(KUNCI_TAMU, JSON.stringify(k)); return pasang(ringkasanTamu(k), '') }

// Ringkasan ditandai pemiliknya ('' = tanpa akun), supaya progres satu akun tidak pernah tampil sesudah keluar atau berganti akun.
const pemilik = () => saya()?.id ?? ''
const [termuat, setTermuat] = createSignal(null)
const pasang = (r, milik) => { setTermuat({ r, milik }); return r }
export const ringkasan = () => (termuat()?.milik === pemilik() ? termuat().r : null)
export async function muatRingkasan() {
  const milik = pemilik()
  return pasang(milik ? await api('/api/mufradat/saya') : ringkasanTamu(mufradatTamu()), milik)
}
export async function simpanProfil(isi) {
  const milik = pemilik()
  return milik ? pasang(await api('/api/mufradat/profil', { method: 'PUT', body: isi }), milik) : simpanTamu({ ...mufradatTamu(), profil: isi })
}
/** Simpan surah yang dibaca saat salat (nomor surah, tanpa Al-Fatihah). */
export async function simpanSalat(surah) {
  const milik = pemilik()
  return milik ? pasang(await api('/api/mufradat/salat', { method: 'PUT', body: { surah } }), milik) : simpanTamu({ ...mufradatTamu(), salat: surah })
}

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

/** Simpan hasil pelajaran/murajaah: antre di perangkat, terapkan lokal, lalu kirim. */
export function catatSelesai(isi, zona) {
  const x = { kunci: crypto.randomUUID().replace(/-/g, ''), waktu: new Date().toISOString(), ...isi }
  catatHari('arab')
  if (!saya()) { simpanTamu(catatTamu(mufradatTamu(), x)); return }
  tulis([...baca(), x])
  if (ringkasan()) pasang(terapkanLokal(ringkasan(), x, zona), pemilik())
  kirimTertunda()
}

let berjalan = null
export function kirimTertunda() {
  if (berjalan) return berjalan
  const milik = pemilik()
  const tugas = (async () => {
    const daftar = baca()
    if (!daftar.length || !milik) return 0
    try {
      const r = await api('/api/mufradat/selesai', { method: 'POST', body: { daftar } })
      const beres = new Set(r.hasil.map((h) => h.kunci))
      const sisa = baca().filter((j) => !beres.has(j.kunci))
      tulis(sisa)
      if (!sisa.length) pasang(r.ringkasan, milik)
      return daftar.length
    } catch { return 0 }
  })()
  berjalan = tugas
  tugas.finally(() => { if (berjalan === tugas) berjalan = null })
  return tugas
}

