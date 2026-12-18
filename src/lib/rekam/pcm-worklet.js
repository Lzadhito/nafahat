// AudioWorklet: mengumpulkan PCM mono dan mengirimnya ke utas utama per ±4096 sampel.
class PengumpulPcm extends AudioWorkletProcessor {
  constructor() {
    super()
    this.buf = new Float32Array(4096)
    this.n = 0
    this.aktif = true
    this.port.onmessage = (e) => {
      if (e.data === 'kuras') { this.kirim(); this.port.postMessage({ terkuras: true }) }
      if (e.data === 'jeda') this.aktif = false
      if (e.data === 'lanjut') this.aktif = true
    }
  }
  kirim() {
    if (this.n === 0) return
    const potong = this.buf.slice(0, this.n)
    this.port.postMessage({ pcm: potong }, [potong.buffer])
    this.n = 0
  }
  process(inputs) {
    const ch = inputs[0]?.[0]
    if (!ch || !this.aktif) return true
    for (let i = 0; i < ch.length; i++) {
      this.buf[this.n++] = ch[i]
      if (this.n === this.buf.length) this.kirim()
    }
    return true
  }
}
registerProcessor('pengumpul-pcm', PengumpulPcm)
