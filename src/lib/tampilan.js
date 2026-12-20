// Tampilan murid untuk admin: admin juga murid (peserta), jadi ia bisa menyembunyikan alat admin
// dan melihat aplikasi persis seperti murid. Ustadz bukan murid, jadi tidak mendapat pilihan ini.
// Hanya mengubah tampilan di perangkat ini; hak akses di server tetap mengikuti peran asli.
import { createSignal } from 'solid-js'
import { saya } from '../api.js'

const KUNCI = 'nafahat-tampilan'

/** Boleh beralih ke tampilan murid: admin yang juga peserta. */
export const bisaTampilMurid = (orang) => !!orang && orang.peran.includes('admin') && orang.peran.includes('peserta')

const [pilihMurid, setPilihMurid] = createSignal(localStorage.getItem(KUNCI) === 'murid')
export const tampilMurid = () => pilihMurid() && bisaTampilMurid(saya())
export function setTampilMurid(nyala) {
  if (nyala) localStorage.setItem(KUNCI, 'murid')
  else localStorage.removeItem(KUNCI)
  setPilihMurid(nyala)
}

/** Peran yang dipakai untuk menyusun layar (tab, bagian, tombol). */
export const peranTampil = () => (tampilMurid() ? ['peserta'] : saya()?.peran ?? [])
