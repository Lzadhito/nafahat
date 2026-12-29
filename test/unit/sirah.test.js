import { describe, expect, it } from 'vitest'
import { pemandangan, petaSirah } from '../../src/lib/sirah/gambar.js'
import { BAGIAN, berikutnya, JENIS, jumlahUrut, PERJALANAN, rujukan, rujukanPelajaran } from '../../src/lib/sirah/isi.js'

const semua = BAGIAN.flatMap((b) => b.perjalanan)
const hijrah = PERJALANAN.at(-1).daftar

describe('Isi Sirah', () => {
  it('30 perjalanan bernomor urut, halamannya maju terus, dan isinya sampai akhir masa Makkah', () => {
    expect(semua.map((p) => p.no)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    for (let i = 1; i < 30; i++) expect(semua[i].hlm).toBeGreaterThan(semua[i - 1].hlm)
    expect(PERJALANAN.map((p) => p.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })
  for (const p of PERJALANAN) {
    it(`${p.judul}: id dan nama surat cocok dengan kerangka, dan setiap adegan bersumber`, () => {
      expect(p.daftar.map((s) => s.id)).toEqual(p.surat.map((_, i) => `${p.id}-${i + 1}`))
      expect(p.daftar.map((s) => s.nama)).toEqual(p.surat)
      for (const s of p.daftar) for (const a of s.adegan) {
        expect(JENIS[a.jenis]).toBeTruthy()
        expect(a.hlm).toBeGreaterThanOrEqual(9)
        expect(a.sampai ?? a.hlm).toBeGreaterThanOrEqual(a.hlm)
        expect(a.sampai ?? a.hlm, `${s.id}: ${a.teks}`).toBeLessThanOrEqual(157)
        expect(Boolean(a.hadis || a.muslim)).toBe(a.jenis === 's')
        expect(Boolean(a.ayat)).toBe(a.jenis === 'q')
      }
    })
    it(`${p.judul}: tebakan, gambar, dan jalannya lengkap`, () => {
      expect(p.daftar.map((s) => Boolean(s.tebak))).toEqual(p.daftar.map((_, i) => i < p.daftar.length - 1))
      for (const s of p.daftar.slice(0, -1)) expect(s.tebak.pilihan[s.tebak.benar]).toBeTruthy()
      p.daftar.forEach((s, i) => expect(pemandangan(p.id, i + 1, s.gambar)).toMatch(/<svg/))
      const { svg, segmen, titik, tinggi } = petaSirah(p.id, p.daftar)
      expect(svg).not.toMatch(/undefined|NaN/)
      expect([segmen.length, titik.length]).toEqual([p.daftar.length - 1, p.daftar.length])
      segmen.forEach((d, i) => { expect(d.startsWith(`M${titik[i].x} ${titik[i].y}`)).toBe(true); expect(d.endsWith(`${titik[i + 1].x} ${titik[i + 1].y}`)).toBe(true) })
      expect(titik.at(-1).y).toBeLessThan(tinggi)
    })
  }
  it('setiap kisah punya satu pelajaran dengan halaman kitab atau nomor hadis', () => {
    for (const s of PERJALANAN.flatMap((p) => p.daftar)) {
      expect(s.pelajaran.teks.length, s.id).toBeLessThanOrEqual(140)
      const r = rujukanPelajaran(s.pelajaran)
      expect(r.length, s.id).toBeGreaterThan(0)
      for (const x of r) expect(`${x.t} ${x.u}`, s.id).not.toMatch(/undefined/)
    }
  })
  it('rujukan menjadi tautan ke halaman yang benar', () => {
    expect(rujukan({ hlm: 149, hadis: 3905 }).map((r) => r.u)).toEqual(['https://sunnah.com/bukhari:3905', 'https://turath.io/book/9820?page=147'])
    expect(rujukan({ muslim: '162c' })[0]).toEqual({ t: 'Muslim 162', u: 'https://sunnah.com/muslim:162c' })
    expect(rujukan({ ayat: { nama: 'Al-‘Alaq', surah: 96, ayat: '1-5' } })[0]).toEqual({ t: 'Al-‘Alaq ayat 1–5', u: 'https://quran.com/96/1-5' })
  })
  it('surat terbuka hanya berurutan', () => {
    expect(jumlahUrut(hijrah, [])).toBe(0)
    expect(jumlahUrut(hijrah, ['hijrah-1', 'hijrah-3'])).toBe(1)
    expect(jumlahUrut(hijrah, hijrah.map((s) => s.id))).toBe(9)
  })
  it('ajakan lanjut mengikuti perjalanan yang terakhir disentuh', () => {
    const tamat = (id) => PERJALANAN.find((p) => p.id === id).daftar.map((s) => s.id)
    expect(berikutnya([]).id).toBe('arab')
    expect(berikutnya(['hijrah-1']).id).toBe('hijrah')
    expect(berikutnya(tamat('terang')).id).toBe('boikot')
    expect(berikutnya(tamat('hijrah')).id).toBe('arab')
    expect(berikutnya(PERJALANAN.flatMap((p) => tamat(p.id)))).toBeUndefined()
  })
})
