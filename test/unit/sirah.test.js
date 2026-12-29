import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pemandangan, petaSirah } from '../../src/lib/sirah/gambar.js'
import { adeganAsal, jalurTafsir, kataAyat, rentangAyat, suratAyat } from '../../src/lib/sirah/ayat.js'
import { cocok } from '../../src/lib/tilawah/isi.js'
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

describe('Makna dan tafsir ayat', () => {
  const tafsir = (s) => JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8'))
  const ayat = PERJALANAN.flatMap((p) => p.daftar).flatMap((s) => s.adegan).filter((a) => a.ayat).map((a) => a.ayat)
  const huruf = (x) => x.replace(/[\u06D6-\u06DC\u0660-\u0669]/g, '').split(/\s+/).filter(Boolean).join(' ')
  it('setiap ayat di adegan ada di satu surat tafsir, dan teksnya sama dengan yang ada di sana', () => {
    expect(ayat.length).toBe(26)
    for (const y of ayat) {
      const r = rentangAyat(y), d = tafsir(r.s), di = `${r.s}:${y.ayat}`
      expect(cocok(d.surat, r).length, di).toBe(1)
      expect(suratAyat(d, r).a, di).toBeLessThanOrEqual(r.a)
      const kata = d.ayat.slice(r.a - 1, r.b).flatMap(([ar], i) => kataAyat(r.s, r.a + i, ar, y.potongan && y.ar))
      if (y.potongan) expect(huruf(kata.filter((k) => k.dikutip).map((k) => k.ar).join(' ')), di).toBe(huruf(y.ar))
      else { expect(huruf(kata.map((k) => k.ar).join(' ')), di).toBe(huruf(y.ar)); expect(kata.some((k) => k.dikutip), di).toBe(false) }
    }
  })
  it('kata bernomor dari 1; arti yang tidak sejalan dengan tafsirnya diganti', () => {
    const kata = (s, a) => kataAyat(s, a, tafsir(s).ayat[a - 1][0])
    expect(kata(74, 5).map((k) => [k.lokasi, k.arti])).toEqual([['74:5:1', 'dan berhala-berhala'], ['74:5:2', undefined]])
    expect(kata(41, 13).filter((k) => k.arti).map((k) => k.lokasi)).toEqual(['41:13:5', '41:13:7'])
    expect(kata(81, 9)[0].arti).toBe('karena (dosa) apa')
  })
  it('jalur ke Tafsir mengingat adegan asalnya', () => {
    const j = jalurTafsir({ s: 96, a: 1, b: 5 }, { a: 1 }, 'wahyu', 2, 3)
    expect(j).toBe('/tilawah/96/1-5/1/wahyu-2-3')
    expect(adeganAsal(j)).toBe('/sirah/wahyu/2/3')
    expect(adeganAsal('/tilawah/96/1-5/1')).toBeNull()
  })
})
