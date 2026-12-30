import { describe, expect, it } from 'vitest'
import { cariBagian } from '../../src/lib/mufradat/jalur.js'
import { PAHAMI, pahamiBerikut, pahamiJatuhTempo, susunPahami } from '../../src/lib/mufradat/pahami.js'

const K = { t: 1, j: '2026-12-30' }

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
    expect(pahamiBerikut(['s78a1-40'], { '78-1': K, '78-2': K })?.surah).toBe(78)
    expect(pahamiBerikut(['s78a1-40'], { '78-1': K, '78-2': K, '78-3': K })).toBeNull()
  })
  it('tiap bacaan langsung diikuti soalnya', () => {
    const s = susunPahami(PAHAMI[1], 'x')
    expect(s.map((x) => x.jenis)).toEqual(['P1', 'P2', 'P1', 'P2', 'P1', 'P2'])
    for (const x of s.filter((y) => y.jenis === 'P2')) expect(x.pilihan).toContain(x.benar)
  })
  it('soal tentang ayat menampilkan ayatnya: pilihan Arab berterjemahan, "menurut ayat n" membawa teks ayat n', () => {
    for (const x of PAHAMI.flatMap((s) => susunPahami(s, 'x')).filter((y) => y.jenis === 'P2')) {
      if (x.arab) for (const p of x.pilihan) { expect(x.artiPilihan[p], x.id).toBeTruthy(); expect(x.qsPilihan[p].surah && x.qsPilihan[p].a, x.id).toBeTruthy() }
      const n = x.judul.match(/^Menurut ayat (\d+)/)?.[1]
      if (n) { expect(x.ayat?.a, x.id).toBe(Number(n)); expect(x.ayat.ar && x.ayat.arti).toBeTruthy() }
    }
  })
  it('soal jatuh tempo disisipkan: terlama lewat dulu, paling banyak tiga, id asing dilewati', () => {
    const p = { '78-1': { t: 1, j: '2027-01-03' }, '78-2': { t: 1, j: '2027-01-01' }, '78-3': { t: 2, j: '2027-01-02' }, '79-1': { t: 1, j: '2026-12-31' }, '79-2': { t: 1, j: '2027-01-02' }, hilang: { t: 1, j: '2020-01-01' } }
    expect(pahamiJatuhTempo(p, '2026-12-30')).toEqual([])
    expect(pahamiJatuhTempo(p, '2027-01-01').map((x) => x.id)).toEqual(['79-1', '78-2'])
    expect(pahamiJatuhTempo(p, '2027-01-05').map((x) => x.id)).toEqual(['79-1', '78-2', '78-3'])
  })
})
