import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pecah } from '../../src/lib/sirah/ayat.js'
import { gambarTafsir } from '../../src/lib/tilawah/gambar.js'
import { idSah, jumlahAyat } from '../../src/lib/tilawah/isi.js'
import { ayatHalaman, halamanAyat, halamanSinggahan, jumlahDibaca, MAKS_HALAMAN } from '../../src/lib/tilawah/mushaf.js'
import { jatuhTempoTafsir, JUZ, juz, juzBerikut, jumlahSegel, soalSinggahan, surahSinggahan, teksPilihan, urai } from '../../src/lib/tilawah/perjalanan.js'

const SINGGAHAN = JUZ.flatMap((j) => j.daftar)
const SURAH = new Map([...new Set(SINGGAHAN.flatMap(surahSinggahan))].map((s) => [s, JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8'))]))
const kutipan = (s) => [s.inti, s.soal, s.sambung, ...s.bacaan.flat().filter((x) => typeof x !== 'string')].filter(Boolean)
const kunci = ([s, a]) => s * 1000 + a

describe('Isi perjalanan tafsir', () => {
  it('30 juz bersambung dari Al-Fatihah sampai An-Nas', () => {
    expect(JUZ).toHaveLength(30)
    expect([JUZ[0].dari, JUZ[29].sampai]).toEqual([[1, 1], [114, 6]])
    for (let i = 1; i < 30; i++) { const [s, a] = JUZ[i - 1].sampai; expect(JUZ[i].dari).toEqual(a < jumlahAyat(s) ? [s, a + 1] : [s + 1, 1]) }
  })
  it('setiap kutipan punya halaman, dan halamannya maju mengikuti buku', () => {
    for (const s of SINGGAHAN) for (const k of kutipan(s)) { expect(k.kutip.length, s.id).toBeGreaterThan(10); expect(String(k.hlm), s.id).toMatch(/^\d{1,3}(–\d{1,3})?$/) }
    for (const j of JUZ) { const h = j.daftar.map((s) => parseInt(s.soal.hlm)); expect(h).toEqual([...h].sort((a, b) => a - b)) }
  })
  it('soal: tiga ayat berbeda, jawabannya dibaca di singgahan itu, potongannya persis dari terjemahan', () => {
    for (const s of SINGGAHAN) {
      const p = s.soal.pilihan.map(urai), id = p.map((x) => `${x.s}:${x.a}`)
      expect(new Set(id).size, s.id).toBe(3)
      expect(s.bacaan.flat(), s.id).toContain(id[s.soal.benar])
      for (const x of p) { const arti = SURAH.get(x.s).ayat[x.a - 1][1]; expect(arti, s.id).toBeTruthy(); if (x.potong) expect(arti).toContain(x.potong) }
    }
  })
  it('tiap pilihan tampil dengan teks Arab dan terjemahan; potongannya bertanda di sisi yang dipotong', () => {
    for (const s of SINGGAHAN) for (const x of s.soal.pilihan.map(urai)) {
      const ayat = SURAH.get(x.s).ayat[x.a - 1], n = pecah(ayat[0]).length, { ar, arti } = teksPilihan(x, ayat), id = `${s.id} ${x.s}:${x.a}`
      expect(arti, id).toBeTruthy()
      if (!x.potong) { expect(ar, id).toBe(ayat[0]); continue }
      const [dari, sampai] = x.kata
      expect(dari >= 1 && dari <= sampai && sampai <= n && sampai - dari + 1 < n, id).toBe(true)
      expect(pecah(ar), id).toHaveLength(sampai - dari + 1)
      for (const teks of [ar, arti]) expect([teks.startsWith('…'), teks.endsWith('…')], id).toEqual([dari > 1, sampai < n])
    }
  })
  it('ayat bacaan ada di mushaf dan di juznya; tiap halaman berisi', () => {
    for (const j of JUZ) for (const s of j.daftar) for (const hal of s.bacaan) {
      expect(hal.length, s.id).toBeGreaterThan(0)
      for (const x of hal.filter((y) => typeof y === 'string')) { const { s: su, a } = urai(x); expect(a).toBeLessThanOrEqual(jumlahAyat(su)); expect(kunci([su, a])).toBeGreaterThanOrEqual(kunci(j.dari)); expect(kunci([su, a])).toBeLessThanOrEqual(kunci(j.sampai)) }
    }
  })
  it('tiap singgahan bergambar, dan gambarnya berubah paling banyak sampai halaman terakhirnya', () => {
    for (const s of SINGGAHAN) {
      const svg = gambarTafsir(s.id)
      expect(svg, s.id).toMatch(/^<svg/)
      expect(svg).not.toMatch(/undefined|NaN/)
      const tahap = [...svg.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].match(/\b[mh]\d\b/g) ?? []).map((x) => Number(x[1]))
      expect(Math.max(...tahap, 1), s.id).toBeLessThanOrEqual(s.bacaan.length)
    }
    expect(gambarTafsir('j31-1')).toBeNull()
  })
  it('hanya singgahan terakhir tanpa kalimat penyambung', () => {
    for (const j of JUZ) expect(j.daftar.map((s) => !s.sambung)).toEqual(j.daftar.map((_, i) => i === j.daftar.length - 1))
  })
})

describe('Halaman mushaf sebelum tafsir', () => {
  it('menyelesaikan semua singgahan berarti membaca 604 halaman, paling banyak empat sekali duduk', () => {
    const semua = new Set()
    for (const s of SINGGAHAN) { const h = halamanSinggahan(s); expect(h.length, s.id).toBeGreaterThan(0); expect(h.length, s.id).toBeLessThanOrEqual(MAKS_HALAMAN); expect(new Set(h).size, s.id).toBe(h.length); h.forEach((x) => semua.add(x)) }
    expect(semua.size).toBe(604)
  })
  it('tiap singgahan membuka halaman yang memuat ayat bacaannya', () => {
    for (const s of SINGGAHAN) {
      const ayat = s.bacaan.flat().filter((x) => typeof x === 'string').map((x) => { const { s: su, a } = urai(x); return halamanAyat(su, a) })
      expect(halamanSinggahan(s).some((h) => ayat.includes(h)), s.id).toBe(true)
    }
  })
  it('604 halaman memuat setiap ayat tepat sekali', () => {
    const ayat = Array.from({ length: 604 }, (_, i) => ayatHalaman(i + 1)).flat()
    expect(ayat).toHaveLength(6236)
    expect(new Set(ayat.map(String)).size).toBe(6236)
    expect([halamanAyat(1, 7), halamanAyat(2, 255), halamanAyat(114, 6)]).toEqual([1, 42, 604])
  })
  it('id halaman tersimpan bersama bacaan tafsir', () => {
    expect(['h1', 'h604'].every(idSah)).toBe(true)
    expect(['h0', 'h605', 'h', 'h1x'].some(idSah)).toBe(false)
    expect(jumlahDibaca(['1:1', 'h1', 'j1-1', 'h604'])).toBe(2)
  })
})

describe('Kemajuan perjalanan tafsir', () => {
  it('segel dihitung berurutan; surat biasa tidak ikut', () => {
    expect(jumlahSegel(1, ['2:1', 'j1-1', 'j1-2', 'j1-4'])).toBe(2)
    expect(juzBerikut([]).no).toBe(1)
    expect(juzBerikut(juz(1).daftar.map((s) => s.id)).no).toBe(2)
    expect(juzBerikut(SINGGAHAN.map((s) => s.id))).toBeNull()
    expect([juz(31), juz('x'), juz(undefined)]).toEqual([null, null, null])
    expect(['j1-1', 'j1-10'].every(idSah)).toBe(true)
    expect(['j1-11', 'j31-1', 'j1-0', 'j1'].some(idSah)).toBe(false)
  })
  it('pilihan teracak tetap menunjuk jawaban yang sama', () => {
    for (const s of SINGGAHAN) for (const benih of ['', 'a', 'b']) { const q = soalSinggahan(s, benih), p = q.pilihan.find((x) => x.jawab === q.benar); expect(p).toMatchObject(urai(s.soal.pilihan[s.soal.benar])) }
  })
  it('ulangan: yang lewat jatuh tempo dulu, paling banyak tiga, tanpa jadwal dianggap jatuh tempo', () => {
    const buka = ['1:1', 'j1-1', 'j1-2', 'j1-3', 'j1-4', 'j1-5']
    const ulang = { 'j1-1': { t: 1, j: '2027-01-02' }, 'j1-2': { t: 1, j: '2027-01-01' }, 'j1-3': { t: 1, j: '2026-12-31' }, 'j1-5': { t: 1, j: '2027-01-01' } }
    expect(jatuhTempoTafsir(buka, ulang, '2027-01-01').map((s) => s.id)).toEqual(['j1-4', 'j1-3', 'j1-2'])
    expect(jatuhTempoTafsir(['1:1'], {}, '2027-01-01')).toEqual([])
  })
})
