import { describe, expect, it } from 'vitest'
import { ayatSiap, BAGIAN_SHALAT, pilihanBawaan, susunArti } from '../../src/lib/mufradat/shalat.js'

const ayat = (a, ...arti) => ({ a, terjemah: '', kata: arti.map((x, i) => ({ p: i + 1, ar: `k${a}${i}`, arti: x })) })
const data = { surah: 1, ayat: [ayat(1, 'satu', 'dua', 'tiga'), ayat(2, 'empat', 'lima')] }
const menyala = (...nomor) => ({ statusKata: (a) => (nomor.includes(a) ? 'selesai' : 'terkunci') })

describe('jalan shalat', () => {
  it('Al-Fatihah lalu Al-Ikhlas', () => expect(BAGIAN_SHALAT.map((b) => b.surah)).toEqual([1, 112]))

  it('ayat siap dibaca hanya bila semua katanya menyala dan belum pernah dibaca', () => {
    expect(ayatSiap(data, menyala(), [])).toBe(null)
    expect(ayatSiap(data, menyala(1, 2), []).a).toBe(1)
    expect(ayatSiap(data, menyala(1, 2), ['1:1']).a).toBe(2)
    expect(ayatSiap(data, menyala(1, 2), ['1:1', '1:2'])).toBe(null)
  })

  it('ubin arti memuat semua arti dan tidak pernah sudah urut', () => {
    for (let i = 0; i < 30; i++) {
      const { benar, ubin } = susunArti(data.ayat[0], `benih-${i}`)
      expect([...ubin].sort()).toEqual([...benar].sort())
      expect(ubin).not.toEqual(benar)
    }
  })

  it('pilihan kata bawaan: satu benar, dua lain yang berbeda', () => {
    const p = pilihanBawaan({ arti: 'Tuhan' }, ['Tuhan', 'nama', 'nama', 'hari', 'jalan'], 'x')
    expect(p).toContain('Tuhan')
    expect(new Set(p).size).toBe(3)
  })
})
