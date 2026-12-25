import { describe, expect, it } from 'vitest'
import { antreTanda } from '../../src/lib/tanda.js'

describe('Antrean tanda kata', () => {
  it('satu permintaan pada satu waktu; daftar terakhir selalu yang tersimpan', async () => {
    const terkirim = []
    let berjalan = 0, maks = 0
    const simpan = antreTanda(async (d) => { maks = Math.max(maks, ++berjalan); await new Promise((r) => setTimeout(r, 5)); terkirim.push(d); berjalan-- }, () => {})
    simpan([1]); simpan([1, 2]); await simpan([2])
    expect(maks).toBe(1)
    expect(terkirim).toEqual([[1], [2]])
  })
  it('gagal dilaporkan dan ketukan berikutnya tetap bisa disimpan', async () => {
    const galat = [], terkirim = []
    let n = 0
    const simpan = antreTanda(async (d) => { if (n++ === 0) throw new Error('putus'); terkirim.push(d) }, (e) => galat.push(e.message))
    await simpan([1]); await simpan([3])
    expect(galat).toEqual(['putus'])
    expect(terkirim).toEqual([[3]])
  })
})
