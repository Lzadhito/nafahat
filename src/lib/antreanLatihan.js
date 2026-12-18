// Antrean jawaban latihan di perangkat: jawaban disimpan dulu, dikirim bila ada jaringan.
// Setiap jawaban punya `kunci` unik dan waktu asli, sehingga pengiriman ulang aman (server idempoten).
import { api } from '../api.js'

const KUNCI = 'nafahat-antrean-latihan'
const baca = () => { try { return JSON.parse(localStorage.getItem(KUNCI) || '[]') } catch { return [] } }
const tulis = (a) => localStorage.setItem(KUNCI, JSON.stringify(a))

export const kunciBaru = () => crypto.randomUUID().replace(/-/g, '')
export const jumlahTertunda = () => baca().length

export function tambahJawaban(kartuId, hasil) {
  const j = { kunci: kunciBaru(), kartu_id: kartuId, hasil, waktu: new Date().toISOString() }
  tulis([...baca(), j])
  return j
}

let berjalan = null
/** Kirim semua jawaban tertunda. Yang ditolak server (galat) dibuang agar antrean tidak macet. */
export function kirimTertunda() {
  if (berjalan) return berjalan
  const tugas = (async () => {
    try {
      const daftar = baca()
      if (!daftar.length) return 0
      const r = await api('/api/latihan/jawab', { method: 'POST', body: { jawaban: daftar } })
      const selesai = new Set(r.hasil.map((h) => h.kunci))
      tulis(baca().filter((j) => !selesai.has(j.kunci)))
      return daftar.length
    } catch { return 0 }
  })()
  berjalan = tugas
  tugas.finally(() => { if (berjalan === tugas) berjalan = null })
  return tugas
}
