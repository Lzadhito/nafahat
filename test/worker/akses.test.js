import { env, SELF } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { masukAkunGoogle, rutePublik } from '../../worker/auth.js'
import { BASIS, dengan, sebagai } from './bantu.js'

const publik = (path, isi, ip = '1.1.1.1') => SELF.fetch(BASIS + path, { method: 'POST', body: JSON.stringify(isi), headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip } })

describe('Masuk lewat tautan pribadi', () => {
  it('tautan sah menghasilkan sesi, tautan palsu ditolak', async () => {
    const ok = await publik('/api/masuk', { token: 'tautan-lain' })
    expect(ok.status).toBe(200)
    const { sesi, orang } = await ok.json()
    expect(orang).toMatchObject({ id: 'lain', peran: ['peserta'] })
    expect((await dengan(sesi)('/api/saya')).status).toBe(200)
    expect((await publik('/api/masuk', { token: 'tautan-palsu' }, '2.2.2.2')).status).toBe(401)
  })
  it('pembukaan berikutnya memakai sesi tanpa tautan', async () => {
    const { sesi } = await (await publik('/api/masuk', { token: 'tautan-lain' })).json()
    expect((await dengan(sesi)('/api/saya')).status).toBe(200)
    expect((await dengan(sesi)('/api/saya')).status).toBe(200)
  })
  it('percobaan gagal berulang dikunci', async () => {
    for (let i = 0; i < 10; i++) await publik('/api/masuk', { token: `salah-${i}` }, '9.9.9.9')
    expect((await publik('/api/masuk', { token: 'tautan-lain' }, '9.9.9.9')).status).toBe(429)
    expect((await publik('/api/masuk', { token: 'tautan-lain' }, '8.8.8.8')).status).toBe(200)
  })
})

describe('Kode masuk sekali pakai', () => {
  it('dibuat dari sesi yang sudah masuk, dipakai sekali di perangkat lain', async () => {
    const { kode } = await (await sebagai('korea')('/api/kode', { method: 'POST' })).json()
    expect(kode).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    const r = await publik('/api/masuk-kode', { kode: kode.toLowerCase() }, '3.3.3.3')
    expect(r.status).toBe(200)
    const { sesi, orang } = await r.json()
    expect(orang.id).toBe('korea')
    expect((await dengan(sesi)('/api/saya')).status).toBe(200)
    expect((await publik('/api/masuk-kode', { kode }, '3.3.3.3')).status).toBe(401) // sudah dipakai
  })
  it('kode baru membatalkan kode lama; kode butuh sesi untuk dibuat', async () => {
    const a = (await (await sebagai('lain')('/api/kode', { method: 'POST' })).json()).kode
    const b = (await (await sebagai('lain')('/api/kode', { method: 'POST' })).json()).kode
    expect((await publik('/api/masuk-kode', { kode: a }, '4.4.4.4')).status).toBe(401)
    expect((await publik('/api/masuk-kode', { kode: b }, '4.4.4.4')).status).toBe(200)
    expect((await sebagai(null)('/api/kode', { method: 'POST' })).status).toBe(401)
  })
})

describe('Keluar', () => {
  it('keluar menghapus sesi', async () => {
    const { sesi } = await (await publik('/api/masuk', { token: 'tautan-ustadz' }, '7.7.7.7')).json()
    expect((await dengan(sesi)('/api/keluar', { method: 'POST' })).status).toBe(200)
    expect((await dengan(sesi)('/api/saya')).status).toBe(401)
  })
})

describe('Masuk dengan Google', () => {
  it('tanpa GOOGLE_CLIENT_ID: konfig kosong dan rute menolak dengan jelas', async () => {
    expect(await (await SELF.fetch(BASIS + '/api/konfig')).json()).toEqual({ google_client_id: null })
    expect((await publik('/api/masuk-google', { credential: 'x' }, '3.3.3.3')).status).toBe(503)
  })
  it('bila Google sudah disiapkan, tautan pribadi ditolak', async () => {
    const req = new Request(BASIS + '/api/masuk', { method: 'POST', body: JSON.stringify({ token: 'tautan-lain' }) })
    expect((await rutePublik(req, { ...env, GOOGLE_CLIENT_ID: 'klien' }, ['masuk'])).status).toBe(410)
  })
  it('akun Google baru otomatis menjadi murid dan masuk; masuk ulang memakai akun yang sama', async () => {
    const r = await masukAkunGoogle(env, { email: 'baru@contoh.id', nama: 'Fulan Baru' })
    expect(r.status).toBe(200)
    const { sesi, orang } = await r.json()
    expect(orang).toMatchObject({ nama: 'Fulan Baru', peran: ['peserta'], email: 'baru@contoh.id', zona: 'Asia/Jakarta' })
    expect((await dengan(sesi)('/api/saya')).status).toBe(200)
    const lagi = await (await masukAkunGoogle(env, { email: 'baru@contoh.id', nama: 'Nama Lain' })).json()
    expect(lagi.orang).toMatchObject({ id: orang.id, nama: 'Fulan Baru' })
    expect((await env.UTAMA.prepare("SELECT COUNT(*) AS n FROM orang WHERE email = 'baru@contoh.id'").first()).n).toBe(1)
  })
  it('akun Google tanpa nama memakai awal email; akun yang dinonaktifkan tidak bisa masuk atau mendaftar ulang', async () => {
    const { orang } = await (await masukAkunGoogle(env, { email: 'tanpanama@contoh.id', nama: '' })).json()
    expect(orang.nama).toBe('tanpanama')
    await env.UTAMA.prepare('UPDATE orang SET aktif = 0 WHERE id = ?').bind(orang.id).run()
    expect((await masukAkunGoogle(env, { email: 'tanpanama@contoh.id', nama: '' })).status).toBe(403)
  })
  it('peran di database tetap: ustadz yang masuk dengan Google tetap ustadz', async () => {
    await env.UTAMA.prepare("UPDATE orang SET email = 'ustadz@contoh.id' WHERE id = 'ustadz'").run()
    expect((await (await masukAkunGoogle(env, { email: 'ustadz@contoh.id', nama: 'X' })).json()).orang.peran).toEqual(['ustadz'])
  })
})

describe('Kelas matn sudah pindah ke BIP', () => {
  it('alamat API kelas tidak ada lagi, juga untuk admin dan ustadz', async () => {
    for (const orang of ['dito', 'ustadz']) for (const j of ['admin/orang', 'admin/pesan', 'pekan', 'beranda', 'kitab', 'latihan/sesi', 'saya/penugasan']) expect((await sebagai(orang)(`/api/${j}`)).status).toBe(404)
  })
  it('saya butuh sesi yang sah dan tidak memuat nomor WhatsApp', async () => {
    expect((await sebagai(null)('/api/saya')).status).toBe(401)
    expect((await sebagai('palsu')('/api/saya')).status).toBe(401)
    const saya = await (await sebagai('lain')('/api/saya')).json()
    expect(saya).toMatchObject({ id: 'lain', peran: ['peserta'] })
    expect(saya).not.toHaveProperty('wa')
  })
})
