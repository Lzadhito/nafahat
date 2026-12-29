import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { hariBelajar } from '../../worker/istiqamah.js'
import { tambahHari, tanggalLokal } from '../../src/lib/waktu.js'
import { kirimJson, sebagai } from './bantu.js'

const hari = (n) => tambahHari(tanggalLokal(new Date(), 'Asia/Jakarta'), n)
const dito = sebagai('dito')

beforeAll(async () => {
  await env.UTAMA.prepare("UPDATE orang SET email = 'dito@contoh.id' WHERE id = 'dito'").run()
  await env.UTAMA.prepare("INSERT INTO tilawah_surat (orang_id, surat, waktu) VALUES ('dito', '1:1', ?)").bind(`${hari(-3)}T03:00:00.000Z`).run()
})

describe('/api/belajar', () => {
  it('menggabungkan hari dari Tafsir dan membaca ulang; belum tersambung', async () => {
    expect(await (await dito('/api/belajar')).json()).toEqual({ hari: [hari(-3)], sinkron: null })
    const r = await kirimJson(dito, '/api/belajar', 'POST', { hari: [['sirah', hari(-1)], ['tafsir', hari(0)], ['sirah', hari(-1)]] })
    expect((await r.json()).hari).toEqual([hari(-3), hari(-1), hari(0)])
  })
  it('menolak isian yang tidak sah', async () => {
    for (const isi of [[], [['arab', hari(0)]], [['sirah', 'kemarin']], [['sirah', hari(5)]]]) expect((await kirimJson(dito, '/api/belajar', 'POST', { hari: isi })).status).toBe(400)
    expect((await sebagai(null)('/api/belajar')).status).toBe(401)
  })
  it('sesudah Istiqamah mengambil: tersambung, dan membaca ulang sirah ikut dikirim', async () => {
    expect((await hariBelajar(env, 'dito@contoh.id', null)).sirah).toEqual([hari(-1)])
    expect((await (await dito('/api/belajar')).json()).sinkron).toBe(hari(0))
  })
})
