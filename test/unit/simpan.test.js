import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { ambilMeta, daftarMeta, hapusRekaman, isiBagian, simpanMeta, tambahSegmen } from '../../src/lib/rekam/simpan.js'

describe('Penyimpanan bertahap di HP', () => {
  it('segmen tersambung berurutan per bagian dan bertahan setelah "muat ulang"', async () => {
    const meta = { id: 'r1', cara: 'A', status: 'merekam', dibuat: 'x', bagian: [{ format: 'audio/mp4', durasiMs: 0 }] }
    await simpanMeta(meta)
    await tambahSegmen({ ...meta, bagian: [{ format: 'audio/mp4', durasiMs: 5000 }] }, 0, 1, new Uint8Array([3, 4]).buffer)
    await tambahSegmen(meta, 0, 0, new Uint8Array([1, 2]).buffer)
    await tambahSegmen(meta, 1, 0, new Uint8Array([9]).buffer)
    // "Muat ulang": modul dibuka lagi tanpa state di memori
    const { _setelUlang } = await import('../../src/lib/rekam/simpan.js')
    _setelUlang()
    expect((await ambilMeta('r1')).status).toBe('merekam')
    const isi = await isiBagian('r1')
    expect(isi.map((x) => [...x])).toEqual([[1, 2, 3, 4], [9]])
    await hapusRekaman('r1')
    expect(await daftarMeta()).toEqual([])
    expect(await isiBagian('r1')).toEqual([])
  })
})
