import { describe, expect, it } from 'vitest'
import { kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), budi = sebagai('budi'), tanpa = sebagai(null)
const selesai = async (f) => (await (await f('/api/sirah')).json()).selesai

describe('Kemajuan Sirah', () => {
  it('perlu masuk; mulai kosong; surat tak dikenal ditolak', async () => {
    expect((await tanpa('/api/sirah')).status).toBe(401)
    expect(await selesai(dito)).toEqual([])
    for (const isi of [{}, { selesai: [] }, { selesai: ['hijrah-99'] }, { selesai: ['terang-11'] }, { selesai: ['belumada-1'] }, { selesai: ['hijrah-1', 7] }]) expect((await kirimJson(dito, '/api/sirah', 'POST', isi)).status).toBe(400)
    expect(await selesai(dito)).toEqual([])
  })
  it('menyimpan surat, aman diulang, dan hanya milik orang itu', async () => {
    await kirimJson(dito, '/api/sirah', 'POST', { selesai: ['hijrah-1'] })
    const r = await (await kirimJson(dito, '/api/sirah', 'POST', { selesai: ['hijrah-1', 'terang-10'] })).json()
    expect(r.selesai).toEqual(['hijrah-1', 'terang-10'])
    expect(await selesai(budi)).toEqual([])
  })
  it('jadwal "Ingat lagi" tersimpan; jawaban yang lebih lama tidak menimpa; isian rusak ditolak', async () => {
    const kirim = (c) => kirimJson(budi, '/api/sirah', 'POST', { ulang: [{ surat: 'arab-2', t: 2, j: '2026-01-04', w: '2026-01-01T00:00:00.000Z', ...c }] })
    for (const c of [{ surat: 'x-1' }, { t: 9 }, { j: 'besok' }, { w: 'kemarin' }]) expect((await kirim(c)).status).toBe(400)
    await kirim({ t: 3, w: '2026-01-05T00:00:00.000Z' })
    await kirim({})
    const r = await (await budi('/api/sirah')).json()
    expect(r.ulang).toEqual({ 'arab-2': { t: 3, j: '2026-01-04', w: '2026-01-05T00:00:00.000Z' } })
  })
})
