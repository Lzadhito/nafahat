import { describe, expect, it } from 'vitest'
import data from '../../data/mufradat/pasangan.json'

describe('pasangan kata mirip', () => {
  const kata = data.pasangan.flat()

  it('setiap kutipan adalah potongan persis dari tafsir ayatnya', () => {
    for (const k of kata) expect(data.tafsir[k.lokasi.split(':').slice(0, 2).join(':')], k.lokasi).toContain(k.kutipan)
  })

  it('berisi dua kata berbeda dari Juz 30, tanpa pasangan ganda', () => {
    for (const p of data.pasangan) {
      expect(p).toHaveLength(2)
      expect(p[0].lokasi).not.toBe(p[1].lokasi)
      for (const k of p) expect(Number(k.lokasi.split(':')[0])).toBeGreaterThanOrEqual(78)
    }
    const kunci = data.pasangan.map((p) => p.map((k) => k.lokasi).sort().join('|'))
    expect(new Set(kunci).size).toBe(kunci.length)
  })

  it('menyebut sumber dan nomor versi', () => {
    expect(data.sumber.versi).toMatch(/^\d+\.\d+\.\d+$/)
    expect(data.sumber.penerbit).toBe('QuranEnc.com')
  })
})
