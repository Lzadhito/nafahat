import { describe, expect, it } from 'vitest'
import data from '../../data/mufradat/pasangan.json'
import { cariAkar } from '../../src/lib/mufradat/akar.js'
import { pasanganMirip, susunMirip } from '../../src/lib/mufradat/mirip.js'
import { miripSesi } from '../../worker/kartuKata.js'
import { AKAR } from '../../worker/data/akar.js'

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

  it('akar dan kata dasar cocok dengan indeks akar Kartu Kata', () => {
    for (const k of kata) {
      const b = cariAkar(AKAR, k.lokasi)
      expect([b.akar, b.lema[b.ini.l]], k.lokasi).toEqual([k.akar, k.lema])
    }
  })

  it('kata yang dibuka selalu di depan, juga bila dipelajari di ayat lain', () => {
    const cari = (lokasi) => { const b = cariAkar(AKAR, lokasi); return pasanganMirip(data, b.akar, b.lema[b.ini.l]) }
    expect(cari('79:1:1').map((p) => p.map((k) => k.lokasi))).toEqual([['79:1:1', '79:2:1']])
    expect(cari('79:2:1')[0][0]).toMatchObject({ lokasi: '79:2:1', surah: 79, a: 2, tafsir: data.tafsir['79:2'] })
    expect(cari('80:33:3')).toHaveLength(2)
    expect(cari('1:2:3')[0].map((k) => k.lokasi)).toEqual(['79:19:3', '114:3:1']) // rabb di Al-Fatihah
    expect(cari('1:1:3')).toEqual([])
    expect(pasanganMirip(data, null, null)).toEqual([])
  })

  it('soal: kutipan milik jawaban benar, pasangan tidak ganda, paling banyak dua', () => {
    const p = miripSesi(['79:1:1', '79:2:1', '80:33:3', '1:1:3'])
    expect(p.map((x) => x.untuk)).toEqual(['79:1:1', '79:2:1', '80:33:3', '80:33:3'])
    const ditanya = new Set()
    for (let i = 0; i < 20; i++) {
      const soal = susunMirip({ pasangan: p, baru: new Set(['79:1:1']), benih: `b${i}` })
      expect(soal.map((s) => !!s.perkenalan)).toEqual([true, false, false])
      for (const s of soal.slice(1)) {
        expect(s.pilihan.map((o) => o.lokasi).sort()).toEqual(s.pasangan.map((k) => k.lokasi).sort())
        expect(s.kutipan).toBe(s.pasangan.find((k) => k.lokasi === s.benar).kutipan)
        expect(s.kunci).toEqual([])
      }
      ditanya.add(soal[1].benar)
    }
    expect(ditanya.size).toBe(2)
  })

  it('menyebut sumber dan nomor versi', () => {
    expect(data.sumber.versi).toMatch(/^\d+\.\d+\.\d+$/)
    expect(data.sumber.penerbit).toBe('QuranEnc.com')
  })
})
