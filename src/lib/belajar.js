// Hari belajar (bahasa Arab, Sirah, Tafsir) di perangkat: disimpan dulu di sini, disamakan dengan server bila punya akun.
import { createSignal } from 'solid-js'
import { api, saya } from '../api.js'
import { istiqamah } from './mufradat/jadwal.js'
import { ZONA_TAMU } from './tamu.js'
import { tanggalLokal } from './waktu.js'

const kunci = () => `nafahat-hari-${saya()?.id ?? ''}`
const KOSONG = { hari: [], antre: [], sinkron: null }
const bacaKunci = (k, kosong) => { try { return { ...kosong, ...JSON.parse(localStorage.getItem(k) || '{}') } } catch { return kosong } }
const baca = () => bacaKunci(kunci(), KOSONG)
export const hariIni = () => tanggalLokal(Date.now(), saya()?.zona ?? ZONA_TAMU)

// Ditandai pemiliknya, supaya catatan satu akun tidak tampil sesudah berganti akun.
const [keadaan, setKeadaan] = createSignal(null)
const pasang = (k) => setKeadaan({ ...k, milik: kunci() })
const simpan = (k) => { localStorage.setItem(kunci(), JSON.stringify(k)); pasang(k) }

/** Hari yang tercatat sebelum ada kunci ini: progres tanpa akun menyimpan waktunya sendiri. */
function hariLama() {
  if (saya()) return []
  const waktu = [
    ...(bacaKunci('nafahat-mufradat-tamu', { riwayat: [] }).riwayat.map((r) => r.waktu)),
    ...Object.values(bacaKunci('nafahat-sirah-', { waktu: {} }).waktu),
    ...Object.values(bacaKunci('nafahat-tilawah-', { waktu: {} }).waktu),
  ]
  return waktu.map((w) => tanggalLokal(w, ZONA_TAMU))
}

/** { hari: Set, sinkron, istiqamah, termuat } milik pemakai sekarang. `termuat` = status sambungan sudah diketahui. */
export function belajar() {
  const k = keadaan()?.milik === kunci() ? keadaan() : null
  const isi = k ?? baca()
  const hari = new Set([...isi.hari, ...hariLama()])
  return { hari, sinkron: isi.sinkron, istiqamah: istiqamah([...hari], hariIni()), termuat: !saya() || !!k?.termuat }
}

/** Catat bahwa hari ini belajar. jenis: 'arab' | 'sirah' | 'tafsir'. Bahasa Arab sampai ke server lewat riwayat mufradat. */
export function catatHari(jenis) {
  const k = baca(), t = hariIni()
  const perlu = jenis !== 'arab' && !k.antre.some(([j, d]) => j === jenis && d === t)
  simpan({ ...k, termuat: keadaan()?.milik === kunci() && keadaan().termuat, hari: [...new Set([...k.hari, t])], antre: perlu ? [...k.antre, [jenis, t]] : k.antre })
  if (perlu && saya()) muatBelajar()
}

/** Tampilkan catatan perangkat, kirim yang belum terkirim, lalu ambil catatan akun. */
export async function muatBelajar() {
  pasang(baca())
  if (!saya()) return
  const milik = kunci()
  try {
    const kirim = baca().antre
    const r = await api('/api/belajar', kirim.length ? { method: 'POST', body: { hari: kirim } } : {})
    if (kunci() !== milik) return // sudah keluar atau berganti akun selagi menunggu
    const terkirim = new Set(kirim.map(String))
    const antre = baca().antre.filter((x) => !terkirim.has(String(x)))
    // Pelajaran bahasa Arab yang masih antre (luring) belum ada di server.
    const luring = JSON.parse(localStorage.getItem('nafahat-antrean-mufradat') || '[]').map((x) => tanggalLokal(x.waktu, saya().zona))
    const hari = [...new Set([...r.hari, ...antre.map(([, d]) => d), ...luring])]
    simpan({ hari, antre, sinkron: r.sinkron, termuat: true })
  } catch { /* luring: dicoba lagi saat layar dibuka lagi */ }
}

/** Sesudah progres tanpa akun dipindahkan (`dipakai`) atau dilepas. */
export function lepasBelajarTamu(dipakai) {
  if (dipakai) {
    const tamu = bacaKunci('nafahat-hari-', KOSONG), k = baca()
    simpan({ ...k, hari: [...new Set([...k.hari, ...tamu.hari])], antre: [...k.antre, ...tamu.antre] })
  }
  localStorage.removeItem('nafahat-hari-')
}

const KUNCI_TUTUP = 'nafahat-istiqamah-tutup'
const [ditutup, setDitutup] = createSignal(typeof localStorage !== 'undefined' && localStorage.getItem(KUNCI_TUTUP) === '1')
export { ditutup }
export const tutupKartu = () => { localStorage.setItem(KUNCI_TUTUP, '1'); setDitutup(true) }
