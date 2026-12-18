// Web Worker: PCM float32 mono -> MP3 CBR 48 kbps (lamejs). Bingkai MP3 berdiri sendiri,
// jadi keluaran beberapa sesi encoder bisa disambung menjadi satu berkas yang sah.
import { Mp3Encoder } from '@breezystack/lamejs'

export const KBPS = 48
let enc = null
let keluar = []
let sisa = new Int16Array(0)

const keInt16 = (f) => {
  const s = new Int16Array(f.length)
  for (let i = 0; i < f.length; i++) { const x = Math.max(-1, Math.min(1, f[i])); s[i] = x < 0 ? x * 0x8000 : x * 0x7fff }
  return s
}
const ambil = () => {
  const n = keluar.reduce((a, b) => a + b.length, 0)
  const isi = new Uint8Array(n)
  let o = 0
  for (const b of keluar) { isi.set(b, o); o += b.length }
  keluar = []
  return isi
}

self.onmessage = (e) => {
  const m = e.data
  if (m.jenis === 'mulai') { enc = new Mp3Encoder(1, m.sampleRate, KBPS); keluar = []; sisa = new Int16Array(0) }
  else if (m.jenis === 'pcm') {
    const baru = keInt16(m.pcm)
    const s = new Int16Array(sisa.length + baru.length); s.set(sisa); s.set(baru, sisa.length)
    let o = 0
    for (; o + 1152 <= s.length; o += 1152) { const b = enc.encodeBuffer(s.subarray(o, o + 1152)); if (b.length) keluar.push(b.slice()) }
    sisa = s.slice(o)
  } else if (m.jenis === 'ambil' || m.jenis === 'selesai') {
    if (m.jenis === 'selesai' && enc) {
      if (sisa.length) { const b = enc.encodeBuffer(sisa); if (b.length) keluar.push(b.slice()); sisa = new Int16Array(0) }
      const b = enc.flush(); if (b.length) keluar.push(b.slice())
      enc = null
    }
    const isi = ambil()
    self.postMessage({ id: m.id, isi }, [isi.buffer])
  }
}
