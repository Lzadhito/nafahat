// Statistik pemakaian (PostHog Cloud): apakah orang lain memakai aplikasi, dan apakah masih kembali.
// Ringan: posthog-js dimuat lewat import() dinamis (potongan terpisah, bukan bagian bundel utama) hanya sesudah halaman selesai
// dan peramban menganggur, jadi tidak menyentuh waktu mulai. Peristiwa sebelum itu diantre.
// Hanya jalan di build produksi dan bila VITE_POSTHOG_KEY diisi. Tanpa kunci, tidak ada yang dimuat atau dikirim.
// Yang dikirim: jalur layar (mis. /sirah), peristiwa pasang, dan mode tampilan. Tanpa nama, email, isi catatan, atau progres belajar.
// Autocapture, rekaman sesi, heatmap, survei, dan profil orang dimatikan.
const KUNCI = import.meta.env?.VITE_POSTHOG_KEY
const HOST = import.meta.env?.VITE_POSTHOG_HOST || 'https://us.i.posthog.com'
const MATI = 'analitik-mati' // sengaja tanpa awalan "nafahat-" supaya tidak dihitung sebagai catatan pengunjung lama (lihat rute.js)

/** Sah bila bentuknya kunci proyek PostHog, mis. phc_AbC123. */
export const idSah = (id) => typeof id === 'string' && /^phc_[A-Za-z0-9]{8,}$/.test(id)

/** Pemilik mematikannya di perangkat sendiri: buka alamat dengan ?analytics=off (hidup lagi dengan ?analytics=on; sama di semua aplikasi). */
export function terapkanPilihan(search, simpan) {
  const p = new URLSearchParams(search).get('analytics')
  try {
    if (p === 'off') simpan.setItem(MATI, '1')
    else if (p === 'on') simpan.removeItem(MATI)
  } catch { /* penyimpanan dikunci */ }
}

/** Dikirim hanya bila ID sah, build produksi, perangkat belum dimatikan, dan peramban tidak meminta Do Not Track. */
export function boleh({ id, prod, simpan, dnt }) {
  if (!prod || !idSah(id) || dnt === '1') return false
  try { return !simpan.getItem(MATI) } catch { return true }
}

/** Jalur layar dari hash, tanpa query: "#/sirah/x?a=1" jadi "/sirah/x". Kode undangan lama dan id teman tidak ikut terkirim. */
export const jalurDariHash = (hash) => (hash || '').replace(/^#/, '').split('?')[0].replace(/^\/teman\/(gabung|tulis)\/.*/, '/teman/$1') || '/'

const standalone = () => !!(window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone)

let aktif = false
let antre = [] // peristiwa sebelum posthog-js selesai dimuat
let ph = null
let terakhir = null

function kirim(f) {
  if (ph) f(ph)
  else antre.push(f)
}

/** Kirim peristiwa. Aman dipanggil kapan saja; tidak melakukan apa-apa bila statistik mati. */
export function catat(nama, data) {
  if (aktif) kirim((p) => p.capture(nama, data))
}

function layar() {
  const j = jalurDariHash(location.hash)
  if (j === terakhir) return
  terakhir = j
  // Layar baru bisa diarahkan ulang (alias) lewat replaceState tanpa hashchange; tunggu itu selesai dulu.
  setTimeout(() => {
    const url = location.origin + jalurDariHash(location.hash)
    kirim((p) => p.capture('$pageview', { $current_url: url }))
  }, 0)
}

async function muatPostHog() {
  try {
    const { default: posthog } = await import('posthog-js')
    posthog.init(KUNCI, {
      api_host: HOST,
      defaults: '2025-05-24',
      persistence: 'localStorage', // supaya pengunjung yang kembali dikenali (tanpa cookie); mode memori membuat tiap kunjungan tampak baru
      autocapture: false,
      capture_pageview: false, // routernya berbasis hash; layar dikirim sendiri
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      person_profiles: 'identified_only', // tanpa profil orang; peristiwa anonim cukup untuk retensi
      respect_dnt: true,
      ip: false,
      loaded: (p) => p.register({ display_mode: standalone() ? 'standalone' : 'browser' }),
    })
    ph = posthog
    const a = antre; antre = []; a.forEach(kirim)
  } catch { aktif = false; antre = [] /* skrip diblokir atau tidak ada jaringan: diam saja */ }
}

export function mulaiAnalitik() {
  if (typeof window === 'undefined') return
  let simpan
  try { simpan = localStorage; terapkanPilihan(location.search, simpan) } catch { simpan = { getItem: () => null } }
  if (!boleh({ id: KUNCI, prod: import.meta.env?.PROD, simpan, dnt: navigator.doNotTrack })) return
  aktif = true

  layar()
  window.addEventListener('hashchange', layar)
  window.addEventListener('appinstalled', () => catat('pwa_install'))
  // Nama peristiwa sama di ketiga aplikasi: app_open (display_mode: standalone = dibuka dari layar utama, termasuk iOS) dan pwa_install.
  catat('app_open', { display_mode: standalone() ? 'standalone' : 'browser' })

  // posthog-js baru diminta sesudah halaman selesai dan peramban menganggur.
  const tunda = () => ('requestIdleCallback' in window ? requestIdleCallback(muatPostHog, { timeout: 5000 }) : setTimeout(muatPostHog, 2000))
  if (document.readyState === 'complete') tunda()
  else window.addEventListener('load', tunda, { once: true })
}
