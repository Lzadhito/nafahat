// Statistik pemakaian (Google Analytics 4): apakah orang lain memakai aplikasi, dan apakah masih kembali.
// Hanya jalan di build produksi dan bila ID pengukuran diisi (VITE_GA_MEASUREMENT_ID). Tanpa ID, tidak ada yang dimuat atau dikirim.
// Yang dikirim: jalur layar (mis. /sirah), peristiwa pasang, dan mode tampilan. Tanpa nama, email, isi catatan, atau progres belajar.
const ID = import.meta.env?.VITE_GA_MEASUREMENT_ID
const MATI = 'analitik-mati' // sengaja tanpa awalan "nafahat-" supaya tidak dihitung sebagai catatan pengunjung lama (lihat rute.js)

/** Sah bila bentuknya ID pengukuran GA4, mis. G-ABC123XYZ. */
export const idSah = (id) => typeof id === 'string' && /^G-[A-Z0-9]{4,}$/.test(id)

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
let terakhir = null

/** Kirim peristiwa. Aman dipanggil kapan saja; tidak melakukan apa-apa bila statistik mati. */
export function catat(nama, params = {}) {
  if (aktif) window.gtag('event', nama, params)
}

function layar() {
  const j = jalurDariHash(location.hash)
  if (j === terakhir) return
  terakhir = j
  // Layar baru diarahkan ulang (alias) lewat replaceState tanpa hashchange; tunggu itu selesai dulu.
  setTimeout(() => catat('page_view', { page_path: jalurDariHash(location.hash), page_location: location.origin + '/', page_title: document.title }), 0)
}

export function mulaiAnalitik() {
  if (typeof window === 'undefined') return
  try { terapkanPilihan(location.search, localStorage) } catch { /* abaikan */ }
  let simpan
  try { simpan = localStorage } catch { simpan = { getItem: () => null } }
  if (!boleh({ id: ID, prod: import.meta.env?.PROD, simpan, dnt: navigator.doNotTrack })) return
  aktif = true
  window.dataLayer = window.dataLayer || []
  window.gtag = function () { window.dataLayer.push(arguments) }
  window.gtag('js', new Date())
  window.gtag('config', ID, {
    send_page_view: false, // dikirim sendiri per layar, karena routernya berbasis hash
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: location.origin + '/',
    display_mode: standalone() ? 'standalone' : 'browser',
  })
  const s = document.createElement('script')
  s.async = true
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`
  document.head.appendChild(s)

  layar()
  window.addEventListener('hashchange', layar)
  window.addEventListener('appinstalled', () => catat('pwa_install'))
  // iOS tidak punya appinstalled; dibuka dari layar utama menunjukkan aplikasi terpasang dan dipakai.
  if (standalone()) catat('pwa_open')
}
