// Pengendali satu sesi rekaman: mikrofon, perekam A/B, penyimpanan bertahap, penahan layar,
// dan penanganan gangguan (layar terkunci, latar belakang, telepon, track mikrofon berhenti).
import { buatPerekamA, formatA } from './perekam-a.js'
import { buatPerekamB, FORMAT_B, tersediaB } from './perekam-b.js'
import { ambilMeta, hapusRekaman, jumlahSegmen, simpanMeta, tambahSegmen } from './simpan.js'
import { t } from '../../bahasa/index.js'

export const idBaru = () => {
  const b = crypto.getRandomValues(new Uint8Array(12))
  return 'r' + [...b].map((x) => x.toString(36).padStart(2, '0')).join('').slice(0, 20)
}

export function dukungan() {
  return {
    mikrofon: !!navigator.mediaDevices?.getUserMedia,
    A: formatA(),
    B: tersediaB() ? FORMAT_B : null,
    wakeLock: 'wakeLock' in navigator,
  }
}

/** Pesan yang menjelaskan langkah berikutnya untuk galat getUserMedia. */
export function pesanIzin(err) {
  const n = err?.name
  if (n === 'NotAllowedError' || n === 'SecurityError')
    return t('Izin mikrofon ditolak. Di iPhone: Pengaturan > Safari > Mikrofon > Izinkan, atau ketuk "aA" di bilah alamat > Pengaturan Situs Web > Mikrofon. Di Android Chrome: ketuk ikon gembok di bilah alamat > Izin > Mikrofon > Izinkan. Lalu muat ulang halaman ini. Bila dibuka dari WhatsApp dan tetap ditolak, buka tautan yang sama di Safari atau Chrome.')
  if (n === 'NotFoundError') return t('Mikrofon tidak ditemukan di perangkat ini.')
  if (n === 'NotReadableError') return t('Mikrofon sedang dipakai aplikasi lain (mis. telepon atau perekam suara). Tutup aplikasi itu lalu coba lagi.')
  return t('Mikrofon tidak bisa dibuka ({galat}). Coba buka halaman ini di Safari atau Chrome.', { galat: n ?? err })
}

export class SesiRekam {
  /** @param {{onUbah:(s:SesiRekam)=>void}} o */
  constructor({ onUbah }) {
    this.onUbah = onUbah
    this.meta = null
    this.keadaan = 'siaga' // siaga | menyiapkan | merekam | dijeda | terhenti | siap
    this.pesan = null
    this.kunciLayar = null
    this.perekam = null
    this.stream = null
    this.urut = 0
    this.mulaiPotong = 0
    this._dengar = []
  }

  ubah(sebagian = {}) { Object.assign(this, sebagian); this.onUbah(this) }

  get durasiMs() {
    if (!this.meta) return 0
    const tersimpan = this.meta.bagian.reduce((s, b) => s + b.durasiMs, 0)
    return tersimpan + (this.keadaan === 'merekam' ? performance.now() - this.mulaiPotong : 0)
  }

  /** Muat rekaman yang belum terkirim; rekaman yang tertinggal di tengah perekaman menjadi "terhenti". */
  async muat(id) {
    const meta = await ambilMeta(id)
    if (!meta) return
    if (meta.status === 'merekam') { meta.status = 'terhenti'; await simpanMeta(meta) }
    this.ubah({ meta, keadaan: meta.status === 'terhenti' ? 'terhenti' : 'siap', pesan: meta.status === 'terhenti' ? t('Perekaman sebelumnya terhenti. Bagian yang sudah terekam masih tersimpan.') : null })
  }

  async mulai(cara, info) {
    const meta = { id: idBaru(), cara, status: 'merekam', dibuat: new Date().toISOString(), bagian: [], info }
    await simpanMeta(meta)
    this.meta = meta
    await this._bukaPerekam()
  }

  async lanjutkan() { await this._bukaPerekam() }

  async _bukaPerekam() {
    this.ubah({ keadaan: 'menyiapkan', pesan: null })
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
    } catch (err) {
      this.meta.status = this.meta.bagian.length ? 'terhenti' : 'siap'
      await simpanMeta(this.meta)
      this.ubah({ keadaan: this.meta.bagian.length ? 'terhenti' : 'siaga', pesan: pesanIzin(err) })
      if (!this.meta.bagian.length) { await hapusRekaman(this.meta.id); this.meta = null; this.onUbah(this) }
      return
    }
    const m = this.meta
    // Cara A: tiap sesi MediaRecorder adalah berkas tersendiri -> bagian baru.
    // Cara B: bingkai MP3 bisa disambung -> selalu bagian 0.
    const bagian = m.cara === 'B' && m.bagian.length ? 0 : m.bagian.length
    if (!m.bagian[bagian]) m.bagian[bagian] = { format: m.cara === 'A' ? formatA() || 'audio/webm' : FORMAT_B, durasiMs: 0 }
    this.urut = await jumlahSegmen(m.id, bagian)
    const onSegmen = async (data) => {
      const sekarang = performance.now()
      if (this.keadaan === 'merekam') { m.bagian[bagian].durasiMs += sekarang - this.mulaiPotong; this.mulaiPotong = sekarang }
      await tambahSegmen(m, bagian, this.urut++, data)
    }
    try {
      this.perekam = m.cara === 'A' ? buatPerekamA(this.stream, onSegmen) : await buatPerekamB(this.stream, onSegmen)
      m.bagian[bagian].format = this.perekam.format
      m.status = 'merekam'
      await simpanMeta(m)
      await this.perekam.mulai()
    } catch (err) {
      this._lepasMikrofon()
      m.status = 'terhenti'
      await simpanMeta(m)
      this.ubah({ keadaan: 'terhenti', pesan: t('Perekam tidak bisa dimulai: {pesan}', { pesan: err.message }) })
      return
    }
    this.mulaiPotong = performance.now()
    this._pasangPengawas()
    await this._tahanLayar()
    this.ubah({ keadaan: 'merekam' })
  }

  jeda() {
    if (this.keadaan !== 'merekam') return
    const b = this.meta.bagian.at(this.meta.cara === 'B' ? 0 : -1)
    b.durasiMs += performance.now() - this.mulaiPotong
    this.perekam.jeda()
    simpanMeta(this.meta)
    this.ubah({ keadaan: 'dijeda' })
  }

  async lanjut() {
    if (this.keadaan !== 'dijeda') return
    await this.perekam.lanjut()
    this.mulaiPotong = performance.now()
    this.ubah({ keadaan: 'merekam' })
  }

  /** Selesai merekam (oleh pengguna). */
  async selesai() { await this._tutup('siap') }

  /** Gangguan: simpan yang ada dan tawarkan melanjutkan. */
  async gangguan(alasan) {
    if (this.keadaan !== 'merekam' && this.keadaan !== 'dijeda') return
    await this._tutup('terhenti', t('Perekaman terhenti ({alasan}). Bagian sebelum gangguan tersimpan. Ketuk "Lanjutkan" untuk meneruskan.', { alasan }))
  }

  async _tutup(status, pesan = null) {
    const m = this.meta
    if (this.keadaan === 'merekam') m.bagian.at(m.cara === 'B' ? 0 : -1).durasiMs += performance.now() - this.mulaiPotong
    this.keadaan = 'menutup'
    this._lepasPengawas()
    const galat = await this.perekam?.berhenti()
    this.perekam = null
    this._lepasMikrofon()
    await this.kunciLayar?.release().catch(() => {})
    this.kunciLayar = null
    m.status = status
    await simpanMeta(m)
    this.ubah({ keadaan: status, pesan: galat ? t('{pesan} Ada galat saat menyimpan: {galat}', { pesan: pesan ?? '', galat: galat.message }) : pesan })
  }

  async buang() {
    if (this.perekam) await this._tutup('siap')
    if (this.meta) await hapusRekaman(this.meta.id)
    this.ubah({ meta: null, keadaan: 'siaga', pesan: null })
  }

  async _tahanLayar() {
    if (!('wakeLock' in navigator)) { this.pesanLayar = t('Perangkat ini tidak bisa menahan layar tetap menyala. Sentuh layar sesekali supaya tidak mati.'); return }
    try {
      this.kunciLayar = await navigator.wakeLock.request('screen')
      this.pesanLayar = null
    } catch {
      this.pesanLayar = t('Layar tidak bisa ditahan menyala. Sentuh layar sesekali supaya tidak mati.')
    }
  }

  _lepasMikrofon() {
    this.stream?.getTracks().forEach((t) => t.stop())
    this.stream = null
  }

  _pasangPengawas() {
    const dengar = (sasaran, jenis, fn) => { sasaran.addEventListener(jenis, fn); this._dengar.push(() => sasaran.removeEventListener(jenis, fn)) }
    dengar(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') this.gangguan(t('aplikasi ke latar belakang atau layar terkunci')) })
    dengar(window, 'pagehide', () => this.gangguan(t('halaman ditutup')))
    const track = this.stream.getAudioTracks()[0]
    if (track) {
      dengar(track, 'ended', () => this.gangguan(t('mikrofon berhenti')))
      dengar(track, 'mute', () => this.gangguan(t('mikrofon dipakai aplikasi lain, mis. telepon')))
    }
  }

  _lepasPengawas() { this._dengar.forEach((f) => f()); this._dengar = [] }
}
