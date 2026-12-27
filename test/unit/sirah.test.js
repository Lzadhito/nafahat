import { describe, expect, it } from 'vitest'
import { PEMANDANGAN, SEGMEN } from '../../src/lib/sirah/gambar.js'
import { BAGIAN, JENIS, jumlahUrut, rujukan, SURAT } from '../../src/lib/sirah/isi.js'

const perjalanan = BAGIAN.flatMap((b) => b.perjalanan)

describe('Isi Sirah', () => {
  it('30 perjalanan bernomor urut dan halamannya maju terus', () => {
    expect(perjalanan.map((p) => p.no)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    for (let i = 1; i < 30; i++) expect(perjalanan[i].hlm).toBeGreaterThan(perjalanan[i - 1].hlm)
  })
  it('setiap adegan punya sumber di dalam bab Hijrah (hlm. 140–157), dan jenisnya sesuai rujukannya', () => {
    for (const s of SURAT) for (const a of s.adegan) {
      expect(JENIS[a.jenis]).toBeTruthy()
      expect(a.hlm).toBeGreaterThanOrEqual(140)
      expect(a.sampai ?? a.hlm).toBeLessThanOrEqual(157)
      expect(Boolean(a.hadis)).toBe(a.jenis === 's')
      expect(Boolean(a.ayat)).toBe(a.jenis === 'q')
    }
  })
  it('tebakan ada di semua surat kecuali yang terakhir, dan gambar serta jalannya lengkap', () => {
    expect(SURAT.map((s) => Boolean(s.tebak))).toEqual(SURAT.map((_, i) => i < SURAT.length - 1))
    for (const s of SURAT.slice(0, -1)) expect(s.tebak.pilihan[s.tebak.benar]).toBeTruthy()
    expect(PEMANDANGAN.length).toBe(SURAT.length)
    SEGMEN.forEach((d, i) => { expect(d.startsWith(`M${SURAT[i].x} ${SURAT[i].y}`)).toBe(true); expect(d.endsWith(`${SURAT[i + 1].x} ${SURAT[i + 1].y}`)).toBe(true) })
  })
  it('rujukan menjadi tautan ke halaman yang benar', () => {
    expect(rujukan({ hlm: 149, hadis: 3905 }).map((r) => r.u)).toEqual(['https://sunnah.com/bukhari:3905', 'https://turath.io/book/9820?page=147'])
  })
  it('surat terbuka hanya berurutan', () => {
    expect(jumlahUrut([])).toBe(0)
    expect(jumlahUrut(['hijrah-1', 'hijrah-3'])).toBe(1)
    expect(jumlahUrut(SURAT.map((s) => s.id))).toBe(9)
  })
})
