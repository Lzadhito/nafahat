import { createSignal } from 'solid-js'
// Ajakan memasang aplikasi ke layar utama. Chrome/Android memberi peristiwa beforeinstallprompt; iOS Safari tidak punya,
// jadi di sana yang bisa dilakukan hanya menunjukkan langkahnya. Pilihan "nanti" diingat di perangkat ini.
const KUNCI = 'nafahat-pasang-tunda'
export const TUNDA_MS = 14 * 86400000

/** Sudah dibuka dari layar utama (bukan dari tab peramban)? */
export const sudahTerpasang = (win = window) => !!(win.matchMedia?.('(display-mode: standalone)').matches || win.navigator.standalone)

/** Safari di iPhone/iPad, termasuk iPadOS yang mengaku sebagai Mac. Browser lain di iOS tidak bisa memasang. */
export function iosSafari(ua, maxTouch = 0) {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouch > 1)
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(ua)
}

/** Masih dalam masa tunda sejak ditutup? */
export function sedangDitunda(simpan, sekarang = Date.now()) {
  try { const w = Number(simpan.getItem(KUNCI)); return w > 0 && sekarang - w < TUNDA_MS } catch { return false }
}
export const tundakan = (simpan, sekarang = Date.now()) => { try { simpan.setItem(KUNCI, String(sekarang)) } catch { /* penyimpanan penuh atau dikunci */ } }

// Peristiwa dari peramban hanya datang sekali, jadi ditangkap sejak modul dimuat (diimpor paling awal di main.jsx),
// bukan menunggu komponennya tampil.
export const [acaraPasang, setAcaraPasang] = createSignal(null)
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); setAcaraPasang(e) })
  window.addEventListener('appinstalled', () => setAcaraPasang(null))
}
