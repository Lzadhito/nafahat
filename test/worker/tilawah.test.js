import { describe, expect, it } from 'vitest'
import { kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), budi = sebagai('budi'), tanpa = sebagai(null)
const dibuka = async (f) => (await (await f('/api/tilawah')).json()).buka

describe('Kemajuan Tilawah', () => {
  it('perlu masuk; mulai kosong; surat tak dikenal ditolak', async () => {
    expect((await tanpa('/api/tilawah')).status).toBe(401)
    expect(await dibuka(dito)).toEqual([])
    for (const isi of [{}, { buka: [] }, { buka: ['1:8'] }, { buka: ['115:1'] }, { buka: ['1:1', 7] }, { buka: ['j31-1'] }]) expect((await kirimJson(dito, '/api/tilawah', 'POST', isi)).status).toBe(400)
    expect(await dibuka(dito)).toEqual([])
  })
  it('menyimpan surat, aman diulang, dan hanya milik orang itu', async () => {
    await kirimJson(dito, '/api/tilawah', 'POST', { buka: ['2:1'] })
    const r = await (await kirimJson(dito, '/api/tilawah', 'POST', { buka: ['2:1', '1:1'] })).json()
    expect(r.buka).toEqual(['2:1', '1:1'])
    expect(await dibuka(budi)).toEqual([])
  })
  it('singgahan juz disimpan bersama surat', async () => {
    expect((await (await kirimJson(sebagai('lain'), '/api/tilawah', 'POST', { buka: ['j1-1', '1:1'] })).json()).buka).toEqual(['j1-1', '1:1'])
  })
  it('menerima ratusan surat sekaligus', async () => {
    const banyak = Array.from({ length: 286 }, (_, i) => `2:${i + 1}`)
    expect((await (await kirimJson(budi, '/api/tilawah', 'POST', { buka: banyak })).json()).buka).toEqual(banyak)
  })
})
