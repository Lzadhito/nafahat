// Perkenalan untuk orang baru. Perkenalan Sirah tampil sekali sesudah mendaftar: tandanya disimpan di perangkat sampai
// selesai atau dilewati, jadi tetap ada bila halamannya dimuat ulang. Perkenalan Bahasa Arab tidak butuh tanda:
// ia tampil selama belum ada target belajar (profil mufradat).
import { createSignal } from 'solid-js'

const kunci = (orang) => `nafahat-kenalan-sirah-${orang}`
const [ubah, setUbah] = createSignal(0)

export const mintaKenalan = (orang) => { localStorage.setItem(kunci(orang), '1'); setUbah((n) => n + 1) }
export const selesaiKenalan = (orang) => { localStorage.removeItem(kunci(orang)); setUbah((n) => n + 1) }
export const perluKenalan = (orang) => { ubah(); return !!orang && localStorage.getItem(kunci(orang)) !== null }

/** Sedang tampil: ajakan lain (pasang aplikasi, masuk) menunggu. */
export const [kenalanTampil, setKenalanTampil] = createSignal(false)
