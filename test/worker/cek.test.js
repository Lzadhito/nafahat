import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { unggahRekaman } from '../../src/lib/rekam/antrean.js'
import { tambahHari } from '../../src/lib/waktu.js'
import { acak, buatHalamanKartu, idBaru, kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin')
const HARAKAT = /[\u064B-\u0652]/
let n = 0
async function tugas(halaman) {
  const h = halaman ?? await buatHalamanKartu(env)
  const pekan = tambahHari('2032-01-01', 7 * n++)
  const t = (await (await kirimJson(ustadz, '/api/penugasan', 'PUT', { pekan, penugasan: [{ orang_id: 'dito', halaman_id: h.halaman }] })).json()).penugasan[0].id
  return { ...h, t, pekan }
}
async function setor(t) {
  const rek = idBaru()
  await unggahRekaman({ id: rek, cara: 'B', bagian: [{ format: 'audio/mpeg', bytes: acak(2000, 9), durasiMs: 60000 }], kirim: dito, jeda: () => 0 })
  return (await kirimJson(dito, '/api/setoran', 'POST', { penugasan_id: t, rekaman_id: rek })).json()
}
const buka = (t, siapa = dito) => siapa(`/api/penugasan/${t}/cek/buka`, { method: 'POST' })
const tandai = (t, jenis, ids, siapa = dito) => kirimJson(siapa, `/api/penugasan/${t}/cek/${jenis}`, 'PUT', { kata_ids: ids })
const koreksi = async (s) => { const { id } = await (await ustadz(`/api/setoran/${s}/koreksi/mulai`, { method: 'POST' })).json(); return { id, isi: await (await ustadz(`/api/koreksi/${id}`)).json() } }

describe('Cek sendiri: harakat hanya sesudah setoran terkirim', () => {
  it('sebelum terkirim ditolak dan tidak ada harakat di jawaban mana pun', async () => {
    const { t, halaman } = await tugas()
    const r = await buka(t)
    expect(r.status).toBe(409)
    expect(await r.text()).not.toMatch(HARAKAT)
    expect(await (await dito(`/api/penugasan/${t}/cek`)).text()).not.toMatch(HARAKAT)
    expect(await (await lain(`/api/matn/halaman/${halaman}`)).text()).not.toMatch(HARAKAT)
  })
  it('sesudah terkirim: hanya kata yang disetujui, hanya pemiliknya', async () => {
    const { t, kata } = await tugas()
    await env.UTAMA.prepare("UPDATE kata SET berharakat = 'جَحَ', asal = 'admin', disetujui = 0 WHERE id = ?").bind(kata[3]).run()
    await setor(t)
    const c = await (await buka(t)).json()
    expect(Object.keys(c.harakat).map(Number).sort()).toEqual([kata[0], kata[2]].sort())
    expect(c.rekaman).toMatchObject({ ada: true, bagian: [{ durasiMs: 60000 }] })
    for (const s of [lain, ustadz, admin]) {
      expect((await buka(t, s)).status).toBe(404)
      expect((await s(`/api/penugasan/${t}/cek`)).status).toBe(404)
      expect((await tandai(t, 'meleset', [kata[0]], s)).status).toBe(404)
    }
  })
})

describe('Tanda ragu dan meleset', () => {
  it('ragu terkunci begitu harakat dibuka; meleset baru bisa sesudahnya; ustadz melihat keduanya', async () => {
    const { t, kata } = await tugas()
    expect((await tandai(t, 'ragu', [kata[2], kata[0]])).status).toBe(200)
    expect((await tandai(t, 'meleset', [kata[0]])).status).toBe(409)
    const s = await setor(t)
    expect((await tandai(t, 'meleset', [kata[0]])).status).toBe(409)
    await buka(t)
    expect((await tandai(t, 'ragu', [])).status).toBe(409)
    expect((await tandai(t, 'meleset', [kata[1]])).status).toBe(200)
    expect((await dito(`/api/penugasan/${t}/cek/selesai`, { method: 'POST' })).status).toBe(200)
    const k = await koreksi(s.id)
    expect(k.isi.cek).toMatchObject({ ragu: [kata[0], kata[2]], meleset: [kata[1]], sesudah_harakat: false })
    expect(k.isi.kartu).toEqual([]) // tanda murid tidak menjadi kartu; ustadz yang memutuskan
    await ustadz(`/api/koreksi/${k.id}/kirim`, { method: 'POST' })
    expect((await tandai(t, 'meleset', [])).status).toBe(409)
    expect((await (await dito(`/api/koreksi/${k.id}`)).json()).cek).toBeUndefined()
  })
  it('kata dari halaman lain atau isi yang salah ditolak', async () => {
    const { t } = await tugas()
    const asing = await buatHalamanKartu(env)
    expect((await tandai(t, 'ragu', [asing.kata[0]])).status).toBe(404)
    expect((await tandai(t, 'ragu', ['x'])).status).toBe(400)
  })
})

describe('Rekaman sesudah melihat harakat', () => {
  it('mengganti sebelum membuka: tanpa tanda; sesudah membuka: bertanda dan tanda meleset lama dihapus', async () => {
    const { t, kata } = await tugas()
    await setor(t); await setor(t)
    const baca = () => env.UTAMA.prepare('SELECT sesudah_harakat AS n FROM setoran WHERE penugasan_id = ?').bind(t).first()
    expect((await baca()).n).toBe(0)
    await buka(t); await tandai(t, 'meleset', [kata[0]])
    const s = await setor(t)
    expect((await baca()).n).toBe(1)
    expect((await koreksi(s.id)).isi.cek).toMatchObject({ meleset: [], selesai: null, sesudah_harakat: true })
  })
  it('halaman yang sama ditugaskan lagi di pekan lain juga bertanda', async () => {
    const a = await tugas()
    await setor(a.t); await buka(a.t)
    const b = await tugas(a)
    const s = await setor(b.t)
    expect((await koreksi(s.id)).isi.cek.sesudah_harakat).toBe(true)
  })
})

describe('Penugasan yang sudah diberi tanda ragu', () => {
  it('ganti halaman menghapus tandanya; penugasan tetap bisa dihapus', async () => {
    const { t, kata, pekan } = await tugas()
    await tandai(t, 'ragu', [kata[0]])
    const baru = await buatHalamanKartu(env)
    await kirimJson(ustadz, '/api/penugasan', 'PUT', { pekan, penugasan: [{ orang_id: 'dito', halaman_id: baru.halaman }] })
    expect((await (await dito(`/api/penugasan/${t}/cek`)).json()).ragu).toEqual([])
    await tandai(t, 'ragu', [baru.kata[0]])
    expect((await ustadz(`/api/penugasan/${t}`, { method: 'DELETE' })).status).toBe(200)
  })
})

describe('Beranda', () => {
  it('menawarkan cek sesudah setor, dan hilang sesudah selesai', async () => {
    const { t } = await tugas()
    const jenis = async () => (await (await dito('/api/beranda')).json()).tindakan.map((x) => x.jenis)
    expect(await jenis()).not.toContain('cek')
    await setor(t)
    expect(await jenis()).toContain('cek')
    await buka(t); await dito(`/api/penugasan/${t}/cek/selesai`, { method: 'POST' })
    expect(await jenis()).not.toContain('cek')
  })
})
