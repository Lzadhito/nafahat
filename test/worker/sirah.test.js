import { describe, expect, it } from 'vitest'
import { kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), tanpa = sebagai(null)
const selesai = async (f) => (await (await f('/api/sirah')).json()).selesai

describe('Kemajuan Sirah', () => {
  it('perlu masuk; mulai kosong; surat tak dikenal ditolak', async () => {
    expect((await tanpa('/api/sirah')).status).toBe(401)
    expect(await selesai(dito)).toEqual([])
    for (const isi of [{}, { selesai: [] }, { selesai: ['hijrah-99'] }, { selesai: ['terang-11'] }, { selesai: ['badar-1'] }, { selesai: ['hijrah-1', 7] }]) expect((await kirimJson(dito, '/api/sirah', 'POST', isi)).status).toBe(400)
    expect(await selesai(dito)).toEqual([])
  })
  it('menyimpan surat, aman diulang, dan hanya milik orang itu', async () => {
    await kirimJson(dito, '/api/sirah', 'POST', { selesai: ['hijrah-1'] })
    const r = await (await kirimJson(dito, '/api/sirah', 'POST', { selesai: ['hijrah-1', 'terang-10'] })).json()
    expect(r.selesai).toEqual(['hijrah-1', 'terang-10'])
    expect(await selesai(ustadz)).toEqual([])
  })
})
