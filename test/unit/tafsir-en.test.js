import { describe, expect, it } from 'vitest'
import KAMUS from '../../src/bahasa/en/tafsir.json'
import { JUZ, urai } from '../../src/lib/tilawah/perjalanan.js'
import SALAT from '../../data/quest/salat.json'

const SURAH = import.meta.glob('../../public/tilawah/en/*.json', { eager: true, import: 'default' })
const ayat = ({ s, a }) => SURAH[`../../public/tilawah/en/${s}.json`].ayat[a - 1]
const singgahan = JUZ.flatMap((j) => j.daftar)

describe('Tafsir bahasa Inggris', () => {
  it('semua teks perjalanan 30 juz ada padanannya', () => {
    const teks = []
    const telusuri = (x) => {
      if (Array.isArray(x)) return x.forEach(telusuri)
      if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) {
        if (['nama', 'kutip', 'potong', 'rinci'].includes(k) && typeof v === 'string') teks.push(v)
        else telusuri(v)
      }
    }
    telusuri([singgahan, SALAT.pengantar])
    expect(teks.length).toBeGreaterThan(1000)
    expect(teks.filter((x) => !KAMUS[x])).toEqual([])
  })
  it('potongan ayat pilihan jawaban adalah bagian dari terjemahan ayatnya', () => {
    const salah = singgahan.flatMap((x) => x.soal.pilihan.map(urai)).filter((p) => p.potong && !ayat(p)[1].includes(KAMUS[p.potong]))
    expect(salah).toEqual([])
  })
})
