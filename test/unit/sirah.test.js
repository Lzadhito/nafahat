import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BARANG } from '../../src/lib/sirah/barang.js'
import { pemandangan, petaSirah, TENGARA } from '../../src/lib/sirah/gambar.js'
import { adeganAsal, jalurTafsir, kataAyat, rentangAyat, suratAyat } from '../../src/lib/sirah/ayat.js'
import { cocok } from '../../src/lib/tilawah/isi.js'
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
      p.daftar.slice(0, -1).forEach((s, i) => expect(p.daftar[i + 1].adegan[s.tebak.adegan - 1], `${s.id}: adegan jawaban`).toBeTruthy())
      p.daftar.forEach((s, i) => expect(pemandangan(p.id, i + 1, s.gambar)).toMatch(/<svg/))
      const { svg, segmen, titik, tinggi } = petaSirah(p.id, p.daftar)
      expect(svg).not.toMatch(/undefined|NaN/)
      expect([segmen.length, titik.length]).toEqual([p.daftar.length - 1, p.daftar.length])
      segmen.forEach((d, i) => { expect(d.startsWith(`M${titik[i].x} ${titik[i].y}`)).toBe(true); expect(d.endsWith(`${titik[i + 1].x} ${titik[i + 1].y}`)).toBe(true) })
      expect(titik.at(-1).y).toBeLessThan(tinggi)
    })
  }
  it('gambar dan barang setiap kisah ada, dan gambarnya selalu sama untuk kisah yang sama', () => {
    for (const p of PERJALANAN) p.daftar.forEach((s, i) => {
      if (p.id !== 'hijrah') expect(TENGARA, s.id).toHaveProperty(s.gambar)
      if (s.benda) expect(BARANG, s.id).toHaveProperty(s.benda)
      const rupa = () => pemandangan(p.id, i + 1, s.gambar, s.benda).replace(/langit\d+/g, '')
      expect(rupa(), s.id).toBe(rupa())
      expect(rupa(), s.id).not.toMatch(/undefined|NaN/)
    })
  })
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

describe('Makna dan tafsir ayat', () => {
  const tafsir = (s) => JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8'))
  const ayat = PERJALANAN.flatMap((p) => p.daftar).flatMap((s) => s.adegan).filter((a) => a.ayat).map((a) => a.ayat)
  const huruf = (x) => x.replace(/[\u06D6-\u06DC\u0660-\u0669]/g, '').split(/\s+/).filter(Boolean).join(' ')
  it('setiap ayat di adegan ada di satu surat tafsir, dan teksnya sama dengan yang ada di sana', () => {
    expect(ayat.length).toBeGreaterThanOrEqual(26)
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
