// Mengambil audio rekaman dengan sesi di header, lalu memutarnya dari object URL lokal.
// Alamat API tidak pernah dipakai langsung oleh <audio>, jadi alamat yang disalin tidak berguna bagi orang lain.
import { kirim } from '../api.js'
import { t } from '../bahasa/index.js'

const cache = new Map()
export async function urlAudio(rekamanId, bagian = 0) {
  const kunci = `${rekamanId}/${bagian}`
  if (!cache.has(kunci)) {
    cache.set(kunci, (async () => {
      const res = await kirim(`/api/rekaman/${rekamanId}/bagian/${bagian}/audio`)
      if (!res.ok) { cache.delete(kunci); throw new Error(res.status === 410 ? t('Rekaman sudah dihapus karena masa simpan habis.') : t('Audio tidak bisa diambil (HTTP {status})', { status: res.status })) }
      return URL.createObjectURL(await res.blob())
    })())
  }
  return cache.get(kunci)
}

/** Peta waktu rekaman keseluruhan (ms) ke {bagian, detik di dalam bagian} berdasarkan durasi tiap bagian. */
export function petaWaktu(durasiBagian, ms) {
  let sisa = Math.max(0, ms)
  for (let i = 0; i < durasiBagian.length; i++) {
    const d = durasiBagian[i] ?? 0
    if (sisa < d || i === durasiBagian.length - 1) return { bagian: i, detik: sisa / 1000 }
    sisa -= d
  }
  return { bagian: 0, detik: 0 }
}
export const awalBagian = (durasiBagian, b) => durasiBagian.slice(0, b).reduce((n, d) => n + (d ?? 0), 0)

let sedangMain = null
/** Putar potongan [mulaiMs, mulaiMs + panjangMs) lalu berhenti sendiri. Mengembalikan fungsi berhenti. */
export async function mainkanPotongan(rekamanId, durasiBagian, mulaiMs, panjangMs = 10000) {
  sedangMain?.()
  const { bagian, detik } = petaWaktu(durasiBagian, mulaiMs)
  const a = new Audio(await urlAudio(rekamanId, bagian))
  const berhenti = () => { a.pause(); if (sedangMain === berhenti) sedangMain = null }
  sedangMain = berhenti
  await new Promise((ok) => { a.addEventListener('loadedmetadata', ok, { once: true }); a.load() })
  a.currentTime = Math.min(detik, Number.isFinite(a.duration) ? a.duration : detik)
  const akhir = detik + panjangMs / 1000
  a.addEventListener('timeupdate', () => { if (a.currentTime >= akhir) berhenti() })
  a.addEventListener('ended', berhenti)
  await a.play()
  return berhenti
}
export async function mainkanSuara(rekamanId) {
  sedangMain?.()
  const a = new Audio(await urlAudio(rekamanId, 0))
  const berhenti = () => { a.pause(); if (sedangMain === berhenti) sedangMain = null }
  sedangMain = berhenti
  a.addEventListener('ended', berhenti)
  await a.play()
  return berhenti
}
