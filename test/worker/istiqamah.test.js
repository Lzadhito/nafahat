import { env, SELF } from 'cloudflare:test'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { emailIstiqamah, hariBelajar, ruteIstiqamah } from '../../worker/istiqamah.js'
import { tambahHari, tanggalLokal } from '../../src/lib/waktu.js'
import { BASIS } from './bantu.js'

const siap = { ...env, ISTIQAMAH_SUPABASE_URL: 'https://istiqamah.test', ISTIQAMAH_SUPABASE_ANON_KEY: 'anon' }
const jawab = (status, isi = {}) => vi.fn(async () => new Response(JSON.stringify(isi), { status }))
const google = (data) => ({ identities: [{ provider: 'google', identity_data: data }] })
const hari = (n, zona = 'Asia/Jakarta') => tambahHari(tanggalLokal(new Date(), zona), n)

beforeAll(async () => {
  await env.UTAMA.batch([
    env.UTAMA.prepare("UPDATE orang SET email = 'dito@contoh.id' WHERE id = 'dito'"),
    env.UTAMA.prepare("UPDATE orang SET email = 'kim@contoh.id' WHERE id = 'korea'"),
  ])
  const riwayat = (kunci, orang, tanggal, jenis) => env.UTAMA.prepare("INSERT INTO mufradat_riwayat (kunci, orang_id, waktu, tanggal, jenis, xp, benar, jumlah) VALUES (?, ?, ?, ?, ?, 10, 5, 5)").bind(kunci, orang, `${tanggal}T03:00:00Z`, tanggal, jenis)
  const surat = (orang, id, waktu) => env.UTAMA.prepare('INSERT INTO sirah_surat (orang_id, surat, waktu) VALUES (?, ?, ?)').bind(orang, id, waktu)
  await env.UTAMA.batch([
    riwayat('i1', 'dito', hari(-2), 'pelajaran'), riwayat('i2', 'dito', hari(-2), 'murajaah'), riwayat('i3', 'dito', hari(0), 'murajaah'),
    riwayat('i4', 'dito', hari(-60), 'pelajaran'), riwayat('i6', 'dito', hari(-400), 'pelajaran'), riwayat('i5', 'lain', hari(-1), 'pelajaran'),
    // 16.00 UTC masih hari yang sama di Jakarta, tetapi sudah esoknya di Seoul.
    surat('dito', 'wahyu-1', `${hari(-200)}T03:00:00.000Z`), surat('dito', 'hijrah-1', `${hari(-3)}T16:00:00.000Z`), surat('dito', 'hijrah-2', `${hari(-3)}T16:30:00.000Z`), surat('korea', 'hijrah-1', `${hari(-3)}T16:00:00.000Z`),
  ])
})

describe('Hari belajar untuk Istiqamah', () => {
  it('memberi tiap tanggal sekali, menurut zona orangnya, dan hanya miliknya', async () => {
    expect(await hariBelajar(env, 'dito@contoh.id', hari(-14))).toEqual({ arabic: [hari(-2), hari(0)], sirah: [hari(-3)] })
    expect(await hariBelajar(env, 'kim@contoh.id', null)).toEqual({ arabic: [], sirah: [hari(-2)] })
    expect(await hariBelajar(env, 'dito@contoh.id', hari(-1))).toEqual({ arabic: [hari(0)], sirah: [] })
    expect(await hariBelajar(env, 'siapa@contoh.id', null)).toEqual({ arabic: [], sirah: [] })
  })
  it('tanpa tanggal awal memberi seluruh riwayat; tanggal awal yang lama tidak dipotong', async () => {
    const semua = { arabic: [hari(-400), hari(-60), hari(-2), hari(0)], sirah: [hari(-200), hari(-3)] }
    expect(await hariBelajar(env, 'dito@contoh.id', null)).toEqual(semua)
    expect(await hariBelajar(env, 'dito@contoh.id', hari(-400))).toEqual(semua)
    expect(await hariBelajar(env, 'dito@contoh.id', hari(-60))).toEqual({ arabic: semua.arabic.slice(1), sirah: [hari(-3)] })
    expect(await hariBelajar(env, 'dito@contoh.id', '2026-99-99')).toEqual(semua)
  })
  it('hanya menerima email Google yang terverifikasi', async () => {
    const ambil = jawab(200, google({ email: 'Dito@Contoh.id', email_verified: true }))
    expect(await emailIstiqamah(siap, 'Bearer t', ambil)).toBe('dito@contoh.id')
    expect(ambil).toHaveBeenCalledWith('https://istiqamah.test/auth/v1/user', { headers: { apikey: 'anon', authorization: 'Bearer t' } })
    expect(await emailIstiqamah(siap, null, ambil)).toBeNull()
    expect(await emailIstiqamah(siap, 'Bearer t', jawab(401))).toBeNull()
    expect(await emailIstiqamah(siap, 'Bearer t', jawab(200, google({ email: 'dito@contoh.id', email_verified: false })))).toBeNull()
    expect(await emailIstiqamah(siap, 'Bearer t', jawab(200, { email: 'dito@contoh.id', identities: [{ provider: 'email', identity_data: { email: 'dito@contoh.id', email_verified: true } }] }))).toBeNull()
    await expect(emailIstiqamah(siap, 'Bearer t', jawab(503))).rejects.toThrow('503')
  })
  it('bisa dipanggil dari alamat lain; tanpa token ditolak; belum disiapkan menjawab 503', async () => {
    const pra = await SELF.fetch(`${BASIS}/api/istiqamah`, { method: 'OPTIONS' })
    expect(pra.status).toBe(204)
    expect(pra.headers.get('access-control-allow-headers')).toBe('authorization')
    expect((await SELF.fetch(`${BASIS}/api/istiqamah`)).status).toBe(503)
    const r = await ruteIstiqamah(new Request(`${BASIS}/api/istiqamah`), siap, ['istiqamah'])
    expect(r.status).toBe(401)
    expect(r.headers.get('access-control-allow-origin')).toBe('*')
    expect((await SELF.fetch(`${BASIS}/api/saya`)).headers.get('access-control-allow-origin')).toBeNull()
  })
})
