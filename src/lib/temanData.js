// Data teman di perangkat. Tidak disimpan: selalu dari server, karena hak melihatnya bisa berubah kapan saja.
import { createSignal } from 'solid-js'
import { api, saya } from '../api.js'

// Ditandai pemiliknya, supaya milik satu akun tidak tampil sesudah berganti akun.
const [simpanan, setSimpanan] = createSignal(null)
const [tanda, setTanda] = createSignal({ milik: null, surat: 0, tahu: true })

export const teman = () => (simpanan()?.milik === saya()?.id ? simpanan()?.data : null) ?? null
export const suratBaru = () => (tanda().milik === saya()?.id ? tanda().surat : 0)
/** Pemberitahuan "Teman terbuka untuk semua" belum dijawab akun ini. */
export const belumTahu = () => tanda().milik === saya()?.id && tanda().tahu === false

const pasang = (milik, data) => {
  if (saya()?.id !== milik) return // sudah keluar atau berganti akun selagi menunggu
  setSimpanan({ milik, data }); setTanda({ milik, surat: data.surat.length, tahu: data.profil.tahu })
}

/** Panggil /api/teman… yang menjawab ringkasan terbaru, lalu tampilkan. */
export async function ubahTeman(path = '', init) {
  const milik = saya().id
  pasang(milik, await api(`/api/teman${path}`, init))
}

export async function muatTanda() {
  const milik = saya()?.id
  if (!milik) return
  try { const r = await api('/api/teman/tanda'); if (saya()?.id === milik) setTanda({ milik, surat: r.surat, tahu: r.tahu }) } catch { /* luring: dicoba lagi nanti */ }
}
