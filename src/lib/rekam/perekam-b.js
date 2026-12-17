// Cara B: PCM lewat AudioWorklet, dikodekan di browser ke MP3 CBR 48 kbps mono.
import urlWorklet from './pcm-worklet.js?url&no-inline'

export const FORMAT_B = 'audio/mpeg'
export const SEGMEN_MS = 5000
export const tersediaB = () => typeof AudioWorkletNode !== 'undefined' && typeof Worker !== 'undefined'

/**
 * @param {MediaStream} stream
 * @param {(data:ArrayBuffer) => Promise<void>} onSegmen
 */
export async function buatPerekamB(stream, onSegmen) {
  const ctx = new AudioContext()
  await ctx.audioWorklet.addModule(urlWorklet)
  const sumber = ctx.createMediaStreamSource(stream)
  const node = new AudioWorkletNode(ctx, 'pengumpul-pcm', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' })
  const enc = new Worker(new URL('./encoder-mp3.worker.js', import.meta.url), { type: 'module' })
  let nomor = 0
  const tunggu = new Map()
  enc.onmessage = (e) => { tunggu.get(e.data.id)?.(e.data.isi); tunggu.delete(e.data.id) }
  const minta = (jenis) => new Promise((ok) => { const id = ++nomor; tunggu.set(id, ok); enc.postMessage({ jenis, id }) })
  const kuras = () => new Promise((ok) => {
    const f = (e) => { if (e.data.terkuras) { node.port.removeEventListener('message', f); ok() } }
    node.port.addEventListener('message', f)
    node.port.postMessage('kuras')
  })
  node.port.onmessage = (e) => { if (e.data.pcm) enc.postMessage({ jenis: 'pcm', pcm: e.data.pcm }, [e.data.pcm.buffer]) }
  node.port.start?.()
  enc.postMessage({ jenis: 'mulai', sampleRate: ctx.sampleRate })

  let antre = Promise.resolve()
  let galat = null
  const simpanSekarang = (jenis = 'ambil') => {
    antre = antre.then(async () => {
      await kuras()
      const isi = await minta(jenis)
      if (isi.byteLength) await onSegmen(isi.buffer)
    }).catch((err) => { galat = err })
    return antre
  }
  let timer = null
  return {
    format: FORMAT_B,
    sampleRate: ctx.sampleRate,
    mulai: async () => { sumber.connect(node); await ctx.resume(); timer = setInterval(simpanSekarang, SEGMEN_MS) },
    jeda: () => { node.port.postMessage('jeda'); simpanSekarang() },
    lanjut: async () => { await ctx.resume(); node.port.postMessage('lanjut') },
    berhenti: async () => {
      clearInterval(timer)
      await simpanSekarang('selesai')
      sumber.disconnect()
      enc.terminate()
      await ctx.close().catch(() => {})
      return galat
    },
  }
}
