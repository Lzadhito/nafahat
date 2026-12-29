// Sesi di perangkat ini disimpan di localStorage. Tautan pribadi berbentuk https://…/#t=TOKEN
// (fragmen tidak dikirim ke server dan tidak masuk log) dan hanya ditukar menjadi sesi.
import { createSignal } from 'solid-js'
import { t, teksGalat } from './bahasa/index.js'
import { mintaKenalan } from './lib/kenalan.js'

const KUNCI = 'nafahat-sesi'

export const [saya, setSaya] = createSignal(null)
export const [siap, setSiap] = createSignal(false)
/** Selesai begitu mulaiSesi() selesai; ditunggu layar pembuka. */
let tandaiSiap
export const sesiSiap = new Promise((r) => { tandaiSiap = r })
export const [galatMasuk, setGalatMasuk] = createSignal(null)

export const token = () => localStorage.getItem(KUNCI)
const simpan = (sesi) => localStorage.setItem(KUNCI, sesi)
/** Baru saja masuk lewat tombol Google (bukan sesi yang dipulihkan): amplop layar masuk masih harus dibuka. */
export const [baruMasuk, setBaruMasuk] = createSignal(false)
export const hapusSesi = () => { localStorage.removeItem(KUNCI); setSaya(null); setBaruMasuk(false) }

export const kirim = (path, init = {}) =>
  fetch(path, { ...init, headers: { ...init.headers, ...(token() && { authorization: `Bearer ${token()}` }) } })

export async function api(path, init = {}) {
  const res = await kirim(path, init.body && typeof init.body === 'object' && !(init.body instanceof Uint8Array) ? { ...init, body: JSON.stringify(init.body), headers: { 'content-type': 'application/json', ...init.headers } } : init)
  if (!res.ok) throw Object.assign(new Error(teksGalat(await res.json().catch(() => null), res.status)), { status: res.status })
  return res.json()
}

async function tukar(path, isi) {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(teksGalat(data, res.status))
  simpan(data.sesi)
  if (data.baru) mintaKenalan(data.orang.id) // sebelum setSaya, supaya perkenalannya langsung tampil
  setSaya(data.orang)
}
/** Setelah keluar, jangan langsung masuk otomatis lagi sampai tombol Google diketuk. */
const KELUAR = 'nafahat-baru-keluar'
export const baruKeluar = () => localStorage.getItem(KELUAR) === '1'

/** Tukar ID token "Masuk dengan Google" menjadi sesi. */
export const masukGoogle = async (credential) => { localStorage.removeItem(KELUAR); await tukar('/api/masuk-google', { credential }); setBaruMasuk(true) }
/** Dipanggil sekali saat aplikasi dibuka: tukar tautan bila ada, lalu pulihkan sesi. */
export async function mulaiSesi() {
  const m = location.hash.match(/[#&]t=([^&]+)/)
  if (m) {
    history.replaceState(null, '', location.pathname + location.search + '#/')
    try { await tukar('/api/masuk', { token: decodeURIComponent(m[1]) }) } catch (e) { setGalatMasuk(e.message) }
  } else if (token()) {
    try { setSaya(await api('/api/saya')) } catch (e) {
      if (e.status === 401) { hapusSesi(); setGalatMasuk(t('Akses Anda sudah dicabut atau berakhir. Silakan masuk lagi.')) }
      else setGalatMasuk(t('Tidak bisa menghubungi server: {pesan}', { pesan: e.message }))
    }
  }
  setSiap(true)
  tandaiSiap()
}
export async function keluar() {
  // Perangkat dulu, baru server: layar tidak sempat memuat dengan sesi yang sudah dihapus.
  const authorization = `Bearer ${token()}`
  localStorage.setItem(KELUAR, '1')
  hapusSesi()
  await fetch('/api/keluar', { method: 'POST', headers: { authorization } }).catch(() => {})
}
