// Statistik pemakaian (Umami Cloud): apakah orang lain memakai aplikasi, dan apakah masih kembali.
// Ringan: skrip ~2 KB tanpa cookie, dimuat async hanya sesudah halaman selesai dan peramban menganggur, jadi tidak menyentuh waktu mulai.
// Hanya jalan di build produksi dan bila VITE_UMAMI_WEBSITE_ID diisi. Tanpa ID, tidak ada yang dimuat atau dikirim.
// Yang dikirim: jalur layar (mis. /sirah), peristiwa pasang, dan mode tampilan. Tanpa nama, email, isi catatan, atau progres belajar.
const ID = import.meta.env?.VITE_UMAMI_WEBSITE_ID
const SKRIP = import.meta.env?.VITE_UMAMI_SCRIPT_URL || 'https://cloud.umami.is/script.js'
const MATI = 'analitik-mati' // sengaja tanpa awalan "nafahat-" supaya tidak dihitung sebagai catatan pengunjung lama (lihat rute.js)

/** Sah bila bentuknya UUID, seperti ID situs di Umami. */
export const idSah = (id) => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)

/** Pemilik mematikannya di perangkat sendiri: buka alamat dengan ?analitik=mati (hidup lagi dengan ?analitik=hidup). */
export function terapkanPilihan(search, simpan) {
  const p = new URLSearchParams(search).get('analitik')
  try {
    if (p === 'mati') simpan.setItem(MATI, '1')
    else if (p === 'hidup') simpan.removeItem(MATI)
  } catch { /* penyimpanan dikunci */ }
}

/** Dikirim hanya bila ID sah, build produksi, perangkat belum dimatikan, dan peramban tidak meminta Do Not Track. */
export function boleh({ id, prod, simpan, dnt }) {
  if (!prod || !idSah(id) || dnt === '1') return false
  try { return !simpan.getItem(MATI) } catch { return true }
}

/** Jalur layar dari hash, tanpa query: "#/sirah/x?a=1" jadi "/sirah/x". */
export const jalurDariHash = (hash) => (hash || '').replace(/^#/, '').split('?')[0] || '/'

const standalone = () => !!(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone)

let aktif = false
let antre = [] // peristiwa sebelum skrip selesai dimuat
let terakhir = null

function kirim(f) {
  if (window.umami) f(window.umami)
  else antre.push(f)
}

/** Kirim peristiwa. Aman dipanggil kapan saja; tidak melakukan apa-apa bila statistik mati. */
export function catat(nama, data) {
  if (aktif) kirim((u) => u.track(nama, data))
}

function layar() {
  const j = jalurDariHash(location.hash)
  if (j === terakhir) return
  terakhir = j
  // Layar baru bisa diarahkan ulang (alias) lewat replaceState tanpa hashchange; tunggu itu selesai dulu.
  setTimeout(() => {
    const url = jalurDariHash(location.hash)
    kirim((u) => u.track((p) => ({ ...p, url, title: document.title })))
  }, 0)
}

function muatSkrip() {
  const s = document.createElement('script')
  s.async = true
  s.defer = true
  s.src = SKRIP
  s.dataset.websiteId = ID
  s.dataset.autoTrack = 'false' // routernya berbasis hash; layar dikirim sendiri
  s.dataset.doNotTrack = 'true'
  s.onload = () => { const a = antre; antre = []; a.forEach(kirim) }
  document.head.appendChild(s)
}

export function mulaiAnalitik() {
  if (typeof window === 'undefined') return
  let simpan
  try { simpan = localStorage; terapkanPilihan(location.search, simpan) } catch { simpan = { getItem: () => null } }
  if (!boleh({ id: ID, prod: import.meta.env?.PROD, simpan, dnt: navigator.doNotTrack })) return
  aktif = true

  layar()
  window.addEventListener('hashchange', layar)
  window.addEventListener('appinstalled', () => catat('pwa_install'))
  // iOS tidak punya appinstalled; dibuka dari layar utama menunjukkan aplikasi terpasang dan dipakai.
  if (standalone()) catat('pwa_open')

  // Skrip baru diminta sesudah halaman selesai dan peramban menganggur.
  const tunda = () => ('requestIdleCallback' in window ? requestIdleCallback(muatSkrip, { timeout: 5000 }) : setTimeout(muatSkrip, 2000))
  if (document.readyState === 'complete') tunda()
  else window.addEventListener('load', tunda, { once: true })
}
