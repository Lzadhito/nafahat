// "Ingat lagi": satu pertanyaan dari kisah lama sesudah kisah baru, berjarak 1/3/7/30 hari seperti Mufradat.
import { terjemahkan } from '../../bahasa/index.js'
import ULANG from '../../../data/sirah/ulang.json' with { type: 'json' }
import { jadwalSesudah } from '../mufradat/jadwal.js'
import { tambahHari, tanggalLokal } from '../waktu.js'

export const SOAL = terjemahkan(ULANG.soal)
export const MAKS_SEHARI = 3

/**
 * Kisah yang pertanyaannya ditawarkan sekarang, atau null. Yang belum pernah ditanya lebih dulu, lalu yang paling lama lewat.
 * @param {{selesai: string[], waktu?: object, ulang?: object}} k
 */
export function pilihSoal(k, hariIni, zona) {
  if (dijawabHari(k, hariIni, zona) >= MAKS_SEHARI) return null
  const calon = []
  for (const id of k.selesai) {
    if (!SOAL[id]) continue
    const c = k.ulang?.[id], segel = k.waktu?.[id]
    // Waktu segel belum diketahui (belum diambil dari server): jangan ditanyakan dulu.
    if (!c && !segel) continue
    const j = c?.j ?? tambahHari(tanggalLokal(segel, zona), 1)
    if (j <= hariIni) calon.push({ id, j, baru: !c })
  }
  calon.sort((a, b) => b.baru - a.baru || a.j.localeCompare(b.j))
  return calon[0]?.id ?? null
}

export const dijawabHari = (k, hariIni, zona) => Object.values(k.ulang ?? {}).filter((c) => tanggalLokal(c.w, zona) === hariIni).length

/** Pertanyaan datang sendiri hanya bersama kisah baru pertama hari itu: belum menjawab dan belum menyegel apa pun hari ini. */
export const perluTanya = (k, hariIni, zona) =>
  !dijawabHari(k, hariIni, zona) && !Object.entries(k.waktu ?? {}).some(([id, w]) => !id.startsWith('m-') && tanggalLokal(w, zona) === hariIni)

/** Catatan sesudah dijawab. Kisah yang baru disegel dianggap tingkat Kenal, jadi benar pertama berjarak 3 hari. */
export function catatanBaru(lama, benar, hariIni) {
  return { ...jadwalSesudah(lama ?? { t: 1, j: hariIni }, benar, hariIni), w: new Date().toISOString() }
}
