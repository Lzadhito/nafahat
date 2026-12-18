import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { unggahRekaman } from '../../src/lib/rekam/antrean.js'
import { acak, buatHalamanSiap, idBaru, kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin'), korea = sebagai('korea')

async function rekamanUtuh(kirim, id = idBaru()) {
  await unggahRekaman({ id, cara: 'B', bagian: [{ format: 'audio/mpeg', bytes: acak(3000, 5), durasiMs: 4000 }], kirim, jeda: () => 0 })
  return id
}
async function tugaskan(halaman, orang, pekan = '2026-12-17', batas) {
  const r = await kirimJson(ustadz, '/api/penugasan', 'PUT', { pekan, penugasan: orang.map((o) => ({ orang_id: o, halaman_id: halaman, ...(batas ? { batas } : {}) })) })
  return r
}

describe('Penugasan oleh ustadz', () => {
  it('hanya ustadz yang menetapkan; dua peserta boleh sehalaman; ulang = ganti, bukan ganda', async () => {
    const h = await buatHalamanSiap(env)
    expect((await tugaskan(h, ['dito'], '2026-12-17')).status).toBe(200)
    const sebagaiPeserta = await kirimJson(lain, '/api/penugasan', 'PUT', { penugasan: [{ orang_id: 'lain', halaman_id: h }] })
    expect(sebagaiPeserta.status).toBe(403)
    expect((await kirimJson(admin, '/api/penugasan', 'PUT', { penugasan: [{ orang_id: 'lain', halaman_id: h }] })).status).toBe(403)
    const dua = await tugaskan(h, ['dito', 'lain'], '2026-12-20') // Minggu -> Kamis 17 Des
    expect((await dua.json()).pekan).toBe('2026-12-17')
    const papan = await (await ustadz('/api/pekan?pekan=2026-12-17')).json()
    const baris = (id) => papan.peserta.find((x) => x.orang_id === id)
    expect(baris('dito').halaman_id).toBe(h)
    expect(baris('lain').halaman_id).toBe(h)
    expect(baris('lain').status).toBe('belum-setor')
    expect(baris('korea').status).toBe('belum-ditugaskan')
    expect(papan.peserta.filter((x) => x.orang_id === 'dito').length).toBe(1)
    expect(baris('dito').batas).toBe('2026-12-18T16:59:00.000Z') // Jumat 23.59 WIB
  })
  it('halaman draf atau peserta bukan peserta ditolak', async () => {
    const h = await buatHalamanSiap(env)
    await env.UTAMA.prepare("UPDATE halaman SET status = 'draf' WHERE id = ?").bind(h).run()
    expect((await tugaskan(h, ['dito'])).status).toBe(404)
    const hs = await buatHalamanSiap(env)
    expect((await tugaskan(hs, ['ustadz'])).status).toBe(404) // ustadz bukan peserta
  })
  it('admin melihat status papan tetapi tanpa rujukan ke rekaman; peserta tidak boleh', async () => {
    const h = await buatHalamanSiap(env)
    await tugaskan(h, ['dito'], '2026-12-24')
    const a = await (await admin('/api/pekan?pekan=2026-12-24')).json()
    expect(a.peserta.find((x) => x.orang_id === 'dito').status).toBe('belum-setor')
    expect(JSON.stringify(a)).not.toMatch(/rekaman_id|setoran_id/)
    expect((await lain('/api/pekan')).status).toBe(403)
  })
  it('peserta hanya melihat penugasannya sendiri', async () => {
    const h = await buatHalamanSiap(env)
    await tugaskan(h, ['korea'], '2026-12-31')
    const milikKorea = await (await korea('/api/saya/penugasan')).json()
    expect(milikKorea.some((x) => x.halaman_id === h)).toBe(true)
    expect((await (await lain('/api/saya/penugasan')).json()).some((x) => x.halaman_id === h)).toBe(false)
  })
})

describe('Setor bacaan', () => {
  it('setoran sampai ke ustadz; penugasan, rekaman, dan status dicek pemiliknya', async () => {
    const h = await buatHalamanSiap(env)
    const t = (await (await tugaskan(h, ['dito', 'lain'], '2027-01-07', '2099-01-01T00:00:00Z')).json()).penugasan
    const tDito = t.find((x) => x.orang_id === 'dito').id, tLain = t.find((x) => x.orang_id === 'lain').id
    const rek = await rekamanUtuh(dito)
    // bukan penugasan sendiri / bukan rekaman sendiri / belum utuh
    expect((await kirimJson(dito, '/api/setoran', 'POST', { penugasan_id: tLain, rekaman_id: rek })).status).toBe(404)
    expect((await kirimJson(lain, '/api/setoran', 'POST', { penugasan_id: tLain, rekaman_id: rek })).status).toBe(404)
    const belum = idBaru()
    await dito(`/api/rekaman/${belum}`, { method: 'PUT', body: JSON.stringify({ cara: 'B' }) })
    expect((await kirimJson(dito, '/api/setoran', 'POST', { penugasan_id: tDito, rekaman_id: belum })).status).toBe(409)
    const ok = await kirimJson(dito, '/api/setoran', 'POST', { penugasan_id: tDito, rekaman_id: rek })
    expect(ok.status).toBe(201)
    expect((await ok.json()).telat).toBe(false)
    // antrean ustadz melihatnya dan bisa memutar; peserta lain dan admin tidak
    const antre = await (await ustadz('/api/setoran')).json()
    const s = antre.find((x) => x.rekaman_id === rek)
    expect(s).toMatchObject({ nama: 'Dito', status: 'sudah-setor', durasi_ms: 4000, halaman: 'hlm. 62–63' })
    expect((await ustadz(`/api/rekaman/${rek}/bagian/0/audio`)).status).toBe(200)
    expect((await lain(`/api/rekaman/${rek}/bagian/0/audio`)).status).toBe(403)
    expect((await admin(`/api/rekaman/${rek}/bagian/0/audio`)).status).toBe(403)
    expect((await lain('/api/setoran')).status).toBe(403)
    expect((await admin('/api/setoran')).status).toBe(403)
  })
  it('setoran bisa diganti sebelum dikoreksi (rekaman lama dihapus); sesudahnya tidak', async () => {
    const h = await buatHalamanSiap(env)
    const [{ id: t }] = (await (await tugaskan(h, ['lain'], '2027-01-14')).json()).penugasan
    const r1 = await rekamanUtuh(lain), r2 = await rekamanUtuh(lain)
    expect((await kirimJson(lain, '/api/setoran', 'POST', { penugasan_id: t, rekaman_id: r1 })).status).toBe(201)
    const ganti = await kirimJson(lain, '/api/setoran', 'POST', { penugasan_id: t, rekaman_id: r2 })
    expect((await ganti.json()).diganti).toBe(true)
    expect((await lain(`/api/rekaman/${r1}`)).status).toBe(404)
    const sisa = await env.AUDIO.prepare('SELECT COUNT(*) AS n FROM potongan WHERE rekaman_id = ?').bind(r1).first()
    expect(sisa.n).toBe(0)
    await env.UTAMA.prepare("UPDATE setoran SET status = 'sedang-dikoreksi' WHERE penugasan_id = ?").bind(t).run()
    const r3 = await rekamanUtuh(lain)
    expect((await kirimJson(lain, '/api/setoran', 'POST', { penugasan_id: t, rekaman_id: r3 })).status).toBe(409)
  })
  it('setoran telat tetap diterima dengan tanda telat, dan batas ditampilkan per zona', async () => {
    const h = await buatHalamanSiap(env)
    const [{ id: t }] = (await (await tugaskan(h, ['korea'], '2027-01-21', '2020-01-01T00:00:00Z')).json()).penugasan
    const rek = await rekamanUtuh(korea)
    const r = await kirimJson(korea, '/api/setoran', 'POST', { penugasan_id: t, rekaman_id: rek })
    expect((await r.json()).telat).toBe(true)
    const mine = await (await korea('/api/saya/penugasan')).json()
    expect(mine.find((x) => x.id === t)).toMatchObject({ status: 'sudah-setor', telat: true })
  })
})
