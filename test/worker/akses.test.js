import { SELF } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { BASIS, dengan, kirimJson, sebagai } from './bantu.js'

const publik = (path, isi, ip = '1.1.1.1') => SELF.fetch(BASIS + path, { method: 'POST', body: JSON.stringify(isi), headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip } })
const admin = sebagai('dito')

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

describe('Admin mengelola orang dan akses', () => {
  it('hanya admin yang boleh', async () => {
    for (const siapa of ['lain', 'ustadz']) {
      expect((await sebagai(siapa)('/api/admin/orang')).status).toBe(403)
      expect((await kirimJson(sebagai(siapa), '/api/admin/orang', 'POST', { nama: 'X', peran: ['peserta'] })).status).toBe(403)
    }
    expect((await sebagai(null)('/api/admin/orang')).status).toBe(401)
    expect((await admin('/api/admin/orang')).status).toBe(200)
  })
  it('membuat orang baru dan tautannya; tautan dicabut langsung tidak berlaku', async () => {
    const r = await kirimJson(admin, '/api/admin/orang', 'POST', { nama: 'Ahmad', peran: ['peserta'], zona: 'Asia/Seoul', wa: '+62 812-3456' })
    expect(r.status).toBe(201)
    const { id, tautan } = await r.json()
    const masuk = await (await publik('/api/masuk', { token: tautan }, '5.5.5.5')).json()
    expect(masuk.orang).toMatchObject({ nama: 'Ahmad', zona: 'Asia/Seoul', wa: '628123456' })
    expect((await dengan(masuk.sesi)('/api/saya')).status).toBe(200)
    // cabut: sesi yang sudah terbuka dan tautan sama-sama mati
    expect((await admin(`/api/admin/orang/${id}/tautan`, { method: 'DELETE' })).status).toBe(200)
    expect((await dengan(masuk.sesi)('/api/saya')).status).toBe(401)
    expect((await publik('/api/masuk', { token: tautan }, '5.5.5.5')).status).toBe(401)
    // buat ulang: tautan baru berlaku, yang lama tetap mati
    const baru = (await (await admin(`/api/admin/orang/${id}/tautan`, { method: 'POST' })).json()).tautan
    expect(baru).not.toBe(tautan)
    expect((await publik('/api/masuk', { token: baru }, '5.5.5.5')).status).toBe(200)
    expect((await publik('/api/masuk', { token: tautan }, '5.5.5.5')).status).toBe(401)
  })
  it('data tidak sah ditolak; zona dan peran divalidasi', async () => {
    expect((await kirimJson(admin, '/api/admin/orang', 'POST', { nama: 'X', peran: ['raja'] })).status).toBe(400)
    expect((await kirimJson(admin, '/api/admin/orang', 'POST', { nama: 'X', peran: ['peserta'], zona: 'Mars/Olympus' })).status).toBe(400)
    expect((await kirimJson(admin, '/api/admin/orang', 'POST', { nama: ' ', peran: ['peserta'] })).status).toBe(400)
  })
  it('orang bisa punya beberapa peran dan harus tetap ada satu admin aktif', async () => {
    expect((await kirimJson(admin, '/api/admin/orang/lain', 'PATCH', { peran: ['peserta', 'ustadz'] })).status).toBe(200)
    expect((await (await sebagai('lain')('/api/saya')).json()).peran).toEqual(['peserta', 'ustadz'])
    // dito dan admin sama-sama admin: satu boleh dilepas, yang terakhir tidak
    expect((await kirimJson(admin, '/api/admin/orang/admin', 'PATCH', { peran: ['peserta'] })).status).toBe(200)
    expect((await kirimJson(admin, '/api/admin/orang/dito', 'PATCH', { peran: ['peserta'] })).status).toBe(409)
    expect((await kirimJson(admin, '/api/admin/orang/dito', 'PATCH', { aktif: false })).status).toBe(409)
  })
  it('menonaktifkan orang mencabut aksesnya', async () => {
    const { id, tautan } = await (await kirimJson(admin, '/api/admin/orang', 'POST', { nama: 'Sementara', peran: ['peserta'] })).json()
    const { sesi } = await (await publik('/api/masuk', { token: tautan }, '6.6.6.6')).json()
    await kirimJson(admin, `/api/admin/orang/${id}`, 'PATCH', { aktif: false })
    expect((await dengan(sesi)('/api/saya')).status).toBe(401)
  })
})

describe('Pengaturan sendiri', () => {
  it('jam pengingat dan pengingat aktif, hanya milik sendiri', async () => {
    const r = await kirimJson(sebagai('korea'), '/api/saya/pengaturan', 'PATCH', { jam_ingat: '05:30', ingat_aktif: false })
    expect(await r.json()).toMatchObject({ id: 'korea', jam_ingat: '05:30', ingat_aktif: false, zona: 'Asia/Seoul' })
    expect((await kirimJson(sebagai('korea'), '/api/saya/pengaturan', 'PATCH', { jam_ingat: '25:00' })).status).toBe(400)
  })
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
  it('admin mencatat email Google peserta; email ganda ditolak', async () => {
    const b = await (await kirimJson(admin, '/api/admin/orang', 'POST', { nama: 'Surel', peran: ['peserta'], email: ' Surel@Contoh.ID ' })).json()
    const daftar = await (await admin('/api/admin/orang')).json()
    expect(daftar.find((o) => o.id === b.id).email).toBe('surel@contoh.id')
    expect((await kirimJson(admin, '/api/admin/orang', 'POST', { nama: 'Ganda', peran: ['peserta'], email: 'surel@contoh.id' })).status).toBe(409)
    expect((await kirimJson(admin, `/api/admin/orang/${b.id}`, 'PATCH', { email: 'bukan-email' })).status).toBe(400)
    expect((await kirimJson(admin, `/api/admin/orang/${b.id}`, 'PATCH', { email: '' })).status).toBe(200)
  })
})
