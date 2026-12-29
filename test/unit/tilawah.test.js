import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ayatSurat, bacaPilihan, berikut, cocok, idSah, jumlahAyat, rapikan, tambahan } from '../../src/lib/tilawah/isi.js'

const SURAH = Array.from({ length: 114 }, (_, i) => i + 1)
const DATA = Object.fromEntries(SURAH.map((s) => [s, JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8'))]))
const nama = (s) => `Surah ${s}`

describe('Isi Tilawah', () => {
  it('114 surah: surat bersambung dari ayat 1 sampai akhir, tanpa celah dan tanpa tumpang tindih', () => {
    for (const s of SURAH) {
      let akhir = 0
      for (const x of DATA[s].surat) { expect([s, x.a]).toEqual([s, akhir + 1]); expect(x.b).toBeGreaterThanOrEqual(x.a); akhir = x.b }
      expect([s, akhir]).toEqual([s, jumlahAyat(s)])
    }
  })
  it('6.236 ayat punya teks Arab, terjemahan, dan tafsir', () => {
    let n = 0
    for (const s of SURAH) {
      expect(DATA[s].ayat.length).toBe(jumlahAyat(s))
      for (const [ar, arti, tafsir] of DATA[s].ayat) { n++; expect(ar).toMatch(/[\u0621-\u064A]/); expect(arti).toMatch(/\p{L}/u); expect(arti).not.toMatch(/\[\d+\]/); expect(tafsir.length).toBeGreaterThan(12) }
    }
    expect(n).toBe(6236)
  })
  it('setiap surat punya kutipan bersumber tanpa judul atau pertanyaan buatan; kutipan Al-Mukhtashar persis dari tafsir ayatnya', () => {
    for (const s of SURAH) for (const x of DATA[s].surat) {
      const di = `${s}:${x.a}`
      expect(Object.keys(x).filter((k) => !['a', 'b', 'isi', 'kait'].includes(k)), di).toEqual([]); expect(x.isi.length, di).toBeGreaterThan(0)
      for (const k of x.isi) {
        if (k.hlm) { expect(k.hlm, di).toBeLessThan(500); continue }
        expect(k.ayat >= x.a && k.ayat <= x.b, di).toBe(true)
        let dari = 0
        for (const potong of k.kutip.split(/ ?… ?/)) { const i = DATA[s].ayat[k.ayat - 1][2].indexOf(potong, dari); expect(i, `${di}: ${potong}`).toBeGreaterThanOrEqual(0); dari = i + potong.length }
      }
    }
  })
})

describe('Memilih ayat', () => {
  it('semua ayat pilihan tercakup, di surah mana pun mulainya', () => {
    for (const s of SURAH) for (let a = 1; a <= jumlahAyat(s); a += 3) {
      const p = rapikan({ s, a, b: a + 4 })
      const ada = new Set(cocok(DATA[s].surat, p).flatMap((x) => ayatSurat(DATA[s], s, x)).filter((v) => v.s === s).map((v) => v.n))
      for (let n = p.a; n <= p.b; n++) expect(ada.has(n), `${s}:${n}`).toBe(true)
    }
  })
  it('Al-Baqarah 1–5 dan 6–10 lengkap, dan ayat yang digabung disebutkan', () => {
    const satu = cocok(DATA[2].surat, { s: 2, a: 1, b: 5 })
    expect(satu.map((x) => [x.a, x.b])).toEqual([[1, 5]])
    expect(tambahan(satu[0], { s: 2, a: 1, b: 5 }, nama)).toBe('Surah 1 6')
    expect(ayatSurat(DATA[2], 2, satu[0]).map((v) => `${v.s}:${v.n}`)).toEqual(['1:6', '2:1', '2:2', '2:3', '2:4', '2:5'])
    const p = { s: 2, a: 6, b: 10 }
    expect(cocok(DATA[2].surat, p).map((x) => tambahan(x, p, nama))).toEqual(['', 'ayat 11–16'])
  })
  it('usulan berikutnya tepat sesudahnya, terus sampai khatam', () => {
    expect(berikut({ s: 2, a: 6, b: 10 }, 16)).toEqual({ s: 2, a: 17, b: 21 })
    expect(berikut({ s: 1, a: 1, b: 7 }, 7)).toEqual({ s: 2, a: 1, b: 7 })
    expect(berikut({ s: 114, a: 1, b: 6 }, 6)).toEqual({ s: 1, a: 1, b: 6 })
  })
  it('isian dirapikan, jalur dan id yang salah ditolak', () => {
    expect(rapikan({ s: 1, a: '9', b: '' })).toEqual({ s: 1, a: 7, b: 7 })
    expect(rapikan({ s: 2, a: '10', b: '6' })).toEqual({ s: 2, a: 6, b: 10 })
    expect(bacaPilihan('2', '6-10')).toEqual({ s: 2, a: 6, b: 10 })
    for (const [s, r] of [['0', '1-1'], ['115', '1-1'], ['1', '1-8'], ['2', '9-3'], ['2', undefined]]) expect(bacaPilihan(s, r)).toBeNull()
    expect(['1:7', '114:6'].every(idSah)).toBe(true)
    expect(['1:8', '115:1', '1:0', '1', 7, null].some(idSah)).toBe(false)
  })
})
