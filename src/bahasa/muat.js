// Memuat kamus sebelum aplikasi dijalankan. Hanya bahasa yang dipilih yang diunduh; bahasa Indonesia tidak butuh kamus.
import { bahasa, pasangKamus } from './index.js'

const KAMUS = { en: () => import('./en/index.js') }

export async function muatBahasa() {
  document.documentElement.lang = bahasa
  // Gagal diunduh (mis. luring): aplikasi tetap jalan dalam bahasa Indonesia.
  if (KAMUS[bahasa]) await KAMUS[bahasa]().then((m) => pasangKamus(m.default), () => {})
}
