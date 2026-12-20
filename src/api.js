// Sesi di perangkat ini disimpan di localStorage. Tautan pribadi berbentuk https://…/#t=TOKEN
// (fragmen tidak dikirim ke server dan tidak masuk log) dan hanya ditukar menjadi sesi.
import { createSignal } from 'solid-js'
import { bacaIsianMasuk } from './lib/masuk.js'

const KUNCI = 'nafahat-sesi'

export const [saya, setSaya] = createSignal(null)
export const [siap, setSiap] = createSignal(false)
export const [galatMasuk, setGalatMasuk] = createSignal(null)

export const token = () => localStorage.getItem(KUNCI)
const simpan = (t) => localStorage.setItem(KUNCI, t)
export const hapusSesi = () => { localStorage.removeItem(KUNCI); setSaya(null) }

export const kirim = (path, init = {}) =>
  fetch(path, { ...init, headers: { ...init.headers, authorization: `Bearer ${token()}` } })

export async function api(path, init = {}) {
  const res = await kirim(path, init.body && typeof init.body === 'object' && !(init.body instanceof Uint8Array) ? { ...init, body: JSON.stringify(init.body), headers: { 'content-type': 'application/json', ...init.headers } } : init)
  if (!res.ok) throw Object.assign(new Error((await res.json().catch(() => null))?.galat ?? `HTTP ${res.status}`), { status: res.status })
  return res.json()
}

async function tukar(path, isi) {
  const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi) })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.galat ?? `HTTP ${res.status}`)
  simpan(data.sesi)
  setSaya(data.orang)
}
/** Masuk dari satu kotak: tautan pribadi (utuh/token) atau kode masuk. */
export async function masuk(teks) {
  const isi = bacaIsianMasuk(teks)
  if (!isi) throw new Error('Tempel tautan masuk dari admin, atau ketik kode 8 huruf.')
  setGalatMasuk(null)
  return isi.jenis === 'kode' ? tukar('/api/masuk-kode', { kode: isi.kode }) : tukar('/api/masuk', { token: isi.token })
}

/** Dipanggil sekali saat aplikasi dibuka: tukar tautan bila ada, lalu pulihkan sesi. */
export async function mulaiSesi() {
  const m = location.hash.match(/[#&]t=([^&]+)/)
  if (m) {
    history.replaceState(null, '', location.pathname + location.search + '#/')
    try { await tukar('/api/masuk', { token: decodeURIComponent(m[1]) }) } catch (e) { setGalatMasuk(e.message) }
  } else if (token()) {
    try { setSaya(await api('/api/saya')) } catch (e) {
      if (e.status === 401) { hapusSesi(); setGalatMasuk('Akses Anda sudah dicabut atau berakhir. Minta tautan baru kepada admin.') }
      else setGalatMasuk(`Tidak bisa menghubungi server: ${e.message}`)
    }
  }
  setSiap(true)
}
export async function keluar() {
  try { await api('/api/keluar', { method: 'POST' }) } catch {}
  hapusSesi()
}
