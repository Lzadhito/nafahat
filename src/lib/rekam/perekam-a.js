import { t } from '../../bahasa/index.js'
// Cara A: MediaRecorder bawaan browser. Potongan diambil tiap 5 detik.

export const TIMESLICE_MS = 5000
const PILIHAN = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm']

export function formatA() {
  if (typeof MediaRecorder === 'undefined') return null
  return PILIHAN.find((t) => MediaRecorder.isTypeSupported(t)) ?? ''
}

/**
 * @param {MediaStream} stream
 * @param {(data:ArrayBuffer) => Promise<void>} onSegmen
 */
export function buatPerekamA(stream, onSegmen) {
  const mimeType = formatA()
  if (mimeType == null) throw new Error(t('MediaRecorder tidak tersedia di browser ini'))
  const rec = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 })
  let antre = Promise.resolve()
  let galat = null
  rec.ondataavailable = (e) => {
    if (!e.data || e.data.size === 0) return
    antre = antre.then(async () => onSegmen(await e.data.arrayBuffer())).catch((err) => { galat = err })
  }
  return {
    get format() { return (rec.mimeType || mimeType || 'audio/webm').replace(/\s/g, '') },
    mulai: () => rec.start(TIMESLICE_MS),
    jeda: () => { if (rec.state === 'recording') { rec.pause(); rec.requestData?.() } },
    lanjut: () => { if (rec.state === 'paused') rec.resume() },
    berhenti: () => new Promise((ok) => {
      if (rec.state === 'inactive') return antre.then(() => ok(galat))
      rec.addEventListener('stop', () => setTimeout(() => antre.then(() => ok(galat)), 0), { once: true })
      rec.stop()
    }),
  }
}
