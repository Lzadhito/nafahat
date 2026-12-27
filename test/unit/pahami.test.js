import { describe, expect, it } from 'vitest'
import { cariBagian } from '../../src/lib/mufradat/jalur.js'
import { PAHAMI, pahamiBerikut, pahamiJatuhTempo, susunPahami, ulangPahami } from '../../src/lib/mufradat/pahami.js'

describe('Pahami Surah', () => {
  it('bahan utuh: bagian ada di jalur, id unik, satu jawaban benar di antara pilihan yang berbeda', () => {
    const soal = PAHAMI.flatMap((s) => { expect(cariBagian(s.bagian)?.surah).toBe(s.surah); return s.langkah.map((l) => l.soal) })
    expect(new Set(soal.map((x) => x.id)).size).toBe(soal.length)
    for (const x of soal) { expect(new Set(x.pilihan).size).toBe(x.pilihan.length); expect(x.pilihan[x.benar]).toBeTruthy() }
  })
  it('ditawarkan hanya sesudah surahnya tuntas dan sebelum semua soal dijawab', () => {
    expect(pahamiBerikut([], {})).toBeNull()
    expect(pahamiBerikut(['s79a1-46'], {})?.surah).toBe(79)
    expect(pahamiBerikut(['s79a1-46', 's78a1-40'], {})?.surah).toBe(78)
    expect(pahamiBerikut(['s78a1-40'], { '78-1': null, '78-2': '2026-12-30' })?.surah).toBe(78)
    expect(pahamiBerikut(['s78a1-40'], { '78-1': null, '78-2': '2026-12-30', '78-3': null })).toBeNull()
  })
  it('tiap bacaan langsung diikuti soalnya', () => {
    const s = susunPahami(PAHAMI[1], 'x')
    expect(s.map((x) => x.jenis)).toEqual(['P1', 'P2', 'P1', 'P2', 'P1', 'P2'])
    for (const x of s.filter((y) => y.jenis === 'P2')) expect(x.pilihan).toContain(x.benar)
  })
  it('hanya soal yang salah yang muncul lagi, tiga hari kemudian', () => {
    expect(ulangPahami(true, '2026-12-30')).toBeNull()
    expect(ulangPahami(false, '2026-12-30')).toBe('2027-01-02')
    const p = { '78-1': null, '78-2': '2027-01-02', hilang: '2020-01-01' }
    expect(pahamiJatuhTempo(p, '2027-01-01')).toEqual([])
    expect(pahamiJatuhTempo(p, '2027-01-02').map((x) => x.id)).toEqual(['78-2'])
  })
})
