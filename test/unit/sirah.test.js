import { describe, expect, it } from 'vitest'
import { pemandangan, petaSirah } from '../../src/lib/sirah/gambar.js'
import { BAGIAN, berikutnya, halamanTurath, JENIS, jumlahUrut, KITAB, PERJALANAN, rujukan, rujukanPelajaran } from '../../src/lib/sirah/isi.js'

const semua = BAGIAN.flatMap((b) => b.perjalanan)
const hijrah = PERJALANAN.find((p) => p.id === 'hijrah').daftar

describe('Isi Sirah', () => {
  it('30 perjalanan bernomor urut, halamannya maju terus, dan isinya berurutan tanpa loncatan', () => {
    expect(semua.map((p) => p.no)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    for (let i = 1; i < 30; i++) expect(semua[i].hlm).toBeGreaterThan(semua[i - 1].hlm)
    expect(PERJALANAN.map((p) => p.no)).toEqual(PERJALANAN.map((_, i) => i + 1))
  })
  for (const p of PERJALANAN) {
    it(`${p.judul}: id dan nama surat cocok dengan kerangka, dan setiap adegan bersumber`, () => {
      expect(p.daftar.map((s) => s.id)).toEqual(p.surat.map((_, i) => `${p.id}-${i + 1}`))
      expect(p.daftar.map((s) => s.nama)).toEqual(p.surat)
      for (const s of p.daftar) for (const a of s.adegan) {
        expect(JENIS[a.jenis]).toBeTruthy()
        expect(a.hlm).toBeGreaterThanOrEqual(9)
        expect(a.sampai ?? a.hlm).toBeGreaterThanOrEqual(a.hlm)
        expect(a.sampai ?? a.hlm, `${s.id}: ${a.teks}`).toBeLessThanOrEqual(450)
        if (a.jenis === 's') expect(a.hadis || a.muslim || a.sunan, `${s.id}: ${a.teks}`).toBeTruthy()
        if (a.jenis === 'k') expect(a.hadis || a.muslim || a.sunan).toBeFalsy()
        if (a.sunan) expect(a.sunan.nilai).toMatch(/sahih|hasan/)
        for (const k of a.kitab ?? []) expect(KITAB[k.id] && k.hlm && k.page).toBeTruthy()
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
  it('halaman Turath mengikuti halaman kosong di buku cetaknya', () => {
    expect([157, 160, 194, 195, 248, 249, 277, 281, 282, 440].map(halamanTurath)).toEqual([155, 157, 191, 191, 244, 244, 271, 275, 275, 433])
    expect(semua.filter((p) => p.no > 11).map((p) => halamanTurath(p.hlm))).toEqual(semua.filter((p) => p.no > 11).map((p) => p.page))
  })
  it('hadis Sunan dan kitab pembanding menjadi tautan', () => {
    expect(rujukan({ sunan: { id: 'abudawud', no: 499, nilai: 'hasan sahih' }, kitab: [{ id: 'umari', bagian: '1', hlm: 275, page: 267 }, { id: 'ausyan', hlm: 91, page: 90 }] })).toEqual([
      { t: 'Abu Dawud 499 (hasan sahih menurut Al-Albani)', u: 'https://sunnah.com/abudawud:499' },
      { t: 'Al-Umari 1/275', u: 'https://turath.io/book/122396?page=267' },
      { t: 'Al-Ausyan hlm. 91', u: 'https://turath.io/book/97932?page=90' },
    ])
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
    expect(berikutnya(tamat(PERJALANAN.at(-1).id)).id).toBe('arab')
    expect(berikutnya(PERJALANAN.flatMap((p) => tamat(p.id)))).toBeUndefined()
  })
})
