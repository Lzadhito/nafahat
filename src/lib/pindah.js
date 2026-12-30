// Memindahkan progres yang dibuat tanpa akun ke akun yang baru saja masuk.
import { createSignal } from 'solid-js'
import { teksGalat } from '../bahasa/index.js'
import { kirim, saya } from '../api.js'
import { kirimTertunda, lepasMufradatTamu, mufradatTamu } from './mufradat/toko.js'
import { lepasSirahTamu, sirahTamu } from './sirah/toko.js'
import { lepasTilawahTamu, tilawahTamu } from './tilawah/toko.js'
import { pratinjau, ringkasanTamu } from './tamu.js'
import { lepasQuestTamu } from './quest/toko.js'
import { lepasShalatTamu } from './mufradat/shalat.js'
import { lepasBelajarTamu } from './belajar.js'
import { selesaiKenalan } from './kenalan.js'

export const adaTamu = () => ['nafahat-mufradat-tamu', 'nafahat-sirah-', 'nafahat-tilawah-'].some((k) => localStorage.getItem(k) !== null)

const [beres, setBeres] = createSignal(0)
const [ditunda, setDitunda] = createSignal(null) // orang yang memilih "Nanti saja"
/** Orangnya sudah masuk, tetapi progres tanpa akun di perangkat ini belum dipindahkan atau dilepas. */
export const perluPindah = () => { beres(); return !!saya() && ditunda() !== saya().id && adaTamu() }
export const nantiSaja = () => setDitunda(saya().id)

/** Kirim progres perangkat. null = sudah tersimpan di akun; selain itu { akun, perangkat }: dua pratinjau untuk dipilih. */
export async function pindahkan(ganti = false) {
  await kirimTertunda() // pelajaran akun ini yang belum terkirim ikut dihitung dalam pratinjaunya
  const m = mufradatTamu(), s = sirahTamu(), f = tilawahTamu()
  const r = await kirim('/api/pindah', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mufradat: m, sirah: { selesai: s.selesai, waktu: s.waktu, ulang: s.ulang }, tilawah: { buka: f.buka, waktu: f.waktu }, ganti }) })
  const d = await r.json().catch(() => null)
  if (r.status === 409 && d?.akun) {
    const terakhir = [...m.riwayat.map((x) => x.waktu), ...Object.values(s.waktu ?? {}), ...Object.values(f.waktu ?? {})].sort().at(-1)
    return { akun: d.akun, perangkat: pratinjau({ ringkasan: ringkasanTamu(m), sirah: s.selesai, tafsir: f.buka, terakhir }) }
  }
  if (!r.ok) throw new Error(teksGalat(d, r.status))
  lepas(true)
  return null
}

/** Hapus progres tanpa akun dari perangkat; `dipakai` bila sudah tersimpan di akun. */
export function lepas(dipakai = false) {
  if (dipakai && sirahTamu().selesai.length) selesaiKenalan(saya().id) // sudah membaca sirah tanpa akun
  lepasMufradatTamu()
  lepasSirahTamu(dipakai)
  lepasTilawahTamu(dipakai)
  lepasBelajarTamu(dipakai)
  lepasQuestTamu(dipakai)
  lepasShalatTamu(saya()?.id, dipakai)
  setDitunda(null)
  setBeres((n) => n + 1)
}
