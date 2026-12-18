import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { bersihkan, jalankanPengingat } from '../../worker/pengingat.js'
import { buatHalamanSiap, buatKartuLengkap, idBaru, kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin'), korea = sebagai('korea')
const U = (iso) => Date.parse(iso)
const pesan = async (untuk, jenis) => (await env.UTAMA.prepare('SELECT * FROM pesan WHERE untuk = ? AND jenis = ?').bind(untuk, jenis).all()).results

describe('Pengingat latihan di dua zona waktu', () => {
  it('pada 10.30 UTC: Korea (19.30) dapat pengingat, WIB (17.30) belum; ulangan tidak menggandakan', async () => {
    await buatKartuLengkap(env, 'dito', 2)
    await buatKartuLengkap(env, 'korea', 3)
    const t = U('2031-01-10T10:30:00Z')
    await jalankanPengingat(env, t)
    expect(await pesan('dito', 'latihan')).toHaveLength(0)
    expect(await pesan('korea', 'latihan')).toHaveLength(1)
    await jalankanPengingat(env, t + 15 * 60000)
    expect(await pesan('korea', 'latihan')).toHaveLength(1)
    await jalankanPengingat(env, U('2031-01-10T11:30:00Z')) // WIB 18.30
    expect(await pesan('dito', 'latihan')).toHaveLength(1)
    expect((await pesan('korea', 'latihan'))[0]).toMatchObject({ tautan: '/latihan', isi: expect.stringContaining('3 kartu') })
  })
  it('dilewati bila sudah berlatih hari itu atau pengingat dimatikan', async () => {
    const [k] = await buatKartuLengkap(env, 'lain', 1)
    await kirimJson(lain, '/api/latihan/jawab', 'POST', { kunci: idBaru(), kartu_id: k, hasil: 'ingat' })
    await jalankanPengingat(env, Date.now() + 1000) // hari ini (UTC) bisa berbeda dari hari lokal; pakai waktu sekarang saja
    const hari = (await pesan('lain', 'latihan')).length
    expect(hari).toBe(0)
    await env.UTAMA.prepare("UPDATE orang SET ingat_aktif = 0 WHERE id = 'dito'").run()
    await buatKartuLengkap(env, 'dito', 1)
    const sebelum = (await pesan('dito', 'latihan')).length
    await jalankanPengingat(env, U('2031-01-11T11:30:00Z'))
    expect((await pesan('dito', 'latihan')).length).toBe(sebelum)
    await env.UTAMA.prepare("UPDATE orang SET ingat_aktif = 1 WHERE id = 'dito'").run()
  })
})

describe('Pengingat batas setor', () => {
  it('sekali, dalam 24 jam sebelum batas, hanya yang belum setor', async () => {
    const h = await buatHalamanSiap(env)
    const batas = '2031-02-01T16:59:00Z'
    const tBelum = idBaru(), tSudah = idBaru()
    await env.UTAMA.prepare('INSERT INTO penugasan (id, pekan, orang_id, halaman_id, batas, ditetapkan_oleh) VALUES (?, ?, ?, ?, ?, ?)').bind(tBelum, '2031-01-30', 'dito', h, batas, 'ustadz').run()
    await env.UTAMA.prepare('INSERT INTO penugasan (id, pekan, orang_id, halaman_id, batas, ditetapkan_oleh) VALUES (?, ?, ?, ?, ?, ?)').bind(tSudah, '2031-01-30', 'korea', h, batas, 'ustadz').run()
    const rek = idBaru()
    await env.UTAMA.prepare("INSERT INTO rekaman (id, pemilik, cara, status, bagian) VALUES (?, 'korea', 'B', 'utuh', '[]')").bind(rek).run()
    await env.UTAMA.prepare('INSERT INTO setoran (id, penugasan_id, rekaman_id) VALUES (?, ?, ?)').bind(idBaru(), tSudah, rek).run()
    await jalankanPengingat(env, U('2031-01-30T10:00:00Z')) // masih >24 jam
    expect(await pesan('dito', 'batas')).toHaveLength(0)
    await jalankanPengingat(env, U('2031-02-01T00:00:00Z'))
    await jalankanPengingat(env, U('2031-02-01T06:00:00Z'))
    expect(await pesan('dito', 'batas')).toHaveLength(1)
    expect(await pesan('korea', 'batas')).toHaveLength(0)
  })
})

describe('Pengingat berbasis kejadian', () => {
  it('penugasan baru dan koreksi terkirim membuat satu pesan tanpa rincian koreksi', async () => {
    const h = await buatHalamanSiap(env)
    const r = await kirimJson(ustadz, '/api/penugasan', 'PUT', { pekan: '2031-03-06', penugasan: [{ orang_id: 'lain', halaman_id: h }] })
    expect(r.status).toBe(200)
    await kirimJson(ustadz, '/api/penugasan', 'PUT', { pekan: '2031-03-06', penugasan: [{ orang_id: 'lain', halaman_id: h }] }) // ulang: tidak ganda
    const p = await pesan('lain', 'penugasan')
    expect(p).toHaveLength(1)
    expect(p[0]).toMatchObject({ tautan: '/setor', isi: expect.stringContaining('ditetapkan') })
  })
})

describe('Pengingat ustadz', () => {
  it('sekali sehari bila ada setoran menunggu', async () => {
    const h = await buatHalamanSiap(env)
    const t = idBaru(), rek = idBaru()
    await env.UTAMA.prepare('INSERT INTO penugasan (id, pekan, orang_id, halaman_id, batas, ditetapkan_oleh) VALUES (?, ?, ?, ?, ?, ?)').bind(t, '2031-04-04', 'dito', h, '2031-04-06T16:59:00Z', 'ustadz').run()
    await env.UTAMA.prepare("INSERT INTO rekaman (id, pemilik, cara, status, bagian) VALUES (?, 'dito', 'B', 'utuh', '[]')").bind(rek).run()
    await env.UTAMA.prepare('INSERT INTO setoran (id, penugasan_id, rekaman_id) VALUES (?, ?, ?)').bind(idBaru(), t, rek).run()
    await jalankanPengingat(env, U('2031-04-05T11:30:00Z'))
    await jalankanPengingat(env, U('2031-04-05T12:30:00Z'))
    expect((await pesan('ustadz', 'ustadz')).filter((m) => m.kunci.endsWith('2031-04-05'))).toHaveLength(1)
  })
})

describe('Kotak keluar dan akses', () => {
  it('hanya admin melihat dan menandai terkirim; peserta dan ustadz ditolak', async () => {
    expect((await dito('/api/admin/pesan')).status).toBe(200) // dito juga admin
    expect((await lain('/api/admin/pesan')).status).toBe(403)
    expect((await ustadz('/api/admin/pesan')).status).toBe(403)
    const daftar = await (await admin('/api/admin/pesan')).json()
    expect(daftar.length).toBeGreaterThan(0)
    expect(daftar[0]).toMatchObject({ nama: expect.any(String), isi: expect.any(String), tautan: expect.stringMatching(/^\//) })
    expect(JSON.stringify(daftar)).not.toMatch(/token|sesi-|tautan-/)
    const id = daftar[0].id
    expect((await admin(`/api/admin/pesan/${id}/terkirim`, { method: 'POST' })).status).toBe(200)
    expect((await admin(`/api/admin/pesan/${id}/terkirim`, { method: 'POST' })).status).toBe(404)
    expect((await (await admin('/api/admin/pesan')).json()).some((m) => m.id === id)).toBe(false)
  })
})

describe('Masa simpan', () => {
  it('audio setoran dan catatan dihapus setelah 90 hari; suara penjelasan tetap', async () => {
    const buat = async (jenis) => { const id = idBaru(); await env.UTAMA.prepare("INSERT INTO rekaman (id, pemilik, cara, status, bagian, jenis) VALUES (?, 'dito', 'B', 'utuh', '[]', ?)").bind(id, jenis).run(); return id }
    const [a, b, c] = [await buat('setoran'), await buat('catatan'), await buat('penjelasan')]
    const r = await bersihkan(env, Date.now() + 10 * 86400000) // belum 90 hari
    expect(r.audio_dihapus).toBe(0)
    await bersihkan(env, Date.now() + 91 * 86400000)
    const kolom = async (id) => (await env.UTAMA.prepare('SELECT audio_dihapus FROM rekaman WHERE id = ?').bind(id).first()).audio_dihapus
    expect(await kolom(a)).toBeTruthy()
    expect(await kolom(b)).toBeTruthy()
    expect(await kolom(c)).toBeNull()
  })
})

describe('Ukuran keberhasilan dan penilaian ustadz', () => {
  it('admin melihat ukuran; ustadz menilai sekali per pekan (ubah menimpa); lainnya ditolak', async () => {
    expect((await lain('/api/admin/ukuran')).status).toBe(403)
    expect((await ustadz('/api/admin/ukuran')).status).toBe(403)
    expect((await kirimJson(lain, '/api/ustadz/penilaian', 'PUT', { nilai: 'sama' })).status).toBe(403)
    expect((await kirimJson(ustadz, '/api/ustadz/penilaian', 'PUT', { nilai: 'enak' })).status).toBe(400)
    await kirimJson(ustadz, '/api/ustadz/penilaian', 'PUT', { nilai: 'lebih-berat' })
    const akhir = await (await kirimJson(ustadz, '/api/ustadz/penilaian', 'PUT', { nilai: 'lebih-ringan' })).json()
    expect((await (await ustadz('/api/ustadz/penilaian')).json()).nilai).toBe('lebih-ringan')
    const u = await (await admin('/api/admin/ukuran')).json()
    expect(u.penilaian_ustadz.filter((x) => x.pekan === akhir.pekan)).toEqual([{ pekan: akhir.pekan, nilai: 'lebih-ringan', n: 1 }])
    expect(u).toMatchObject({ waktu_koreksi: expect.any(Array), setor_tepat_waktu: expect.any(Array), koreksi_dibuka_48_jam: expect.any(Array), kesalahan_per_kategori: expect.any(Array), hari_latihan: { target: 4 } })
    expect(u.setor_tepat_waktu.length).toBeGreaterThan(0)
    expect(u.hari_latihan.peserta.map((p) => p.id)).toContain('dito')
  })
})
