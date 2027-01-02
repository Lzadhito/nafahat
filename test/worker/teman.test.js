import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { tambahHari, tanggalLokal, senin } from '../../src/lib/waktu.js'
import { kirimJson, sebagai } from './bantu.js'

const ORANG = ['aisyah', 'bilal', 'citra', 'dani', 'umar', 'zaid', 'hamza', 'salman']
const f = (id) => sebagai(id)
const ambil = async (id, path = '') => (await f(id)(`/api/teman${path}`)).json()
const kirim = async (id, path, metode, isi) => { const r = await kirimJson(f(id), `/api/teman${path}`, metode, isi ?? {}); return { status: r.status, ...(await r.json()) } }
const hariIni = () => tanggalLokal(Date.now(), 'Asia/Jakarta')
const belajar = (id, tanggal) => env.UTAMA.prepare("INSERT OR IGNORE INTO hari_belajar (orang_id, jenis, tanggal) VALUES (?, 'sirah', ?)").bind(id, tanggal).run()
const baris = (r, id) => r.teman.find((x) => x.id === id)

beforeAll(async () => {
  const { sha256 } = await import('../../worker/util.js')
  for (const id of ORANG) {
    await env.UTAMA.prepare('INSERT OR IGNORE INTO orang (id, nama) VALUES (?, ?)').bind(id, `${id[0].toUpperCase()}${id.slice(1)} Rahasia`).run()
    await env.UTAMA.prepare('INSERT OR IGNORE INTO sesi (sha256, orang_id) VALUES (?, ?)').bind(await sha256(`sesi-${id}`), id).run()
    await belajar(id, hariIni())
    await belajar(id, tambahHari(senin(hariIni()), -1)) // pekan lalu
  }
})

describe('Lingkaran', () => {
  let kode
  it('teman hanya menerima hari pekan ini, dan tidak sama sekali dari yang menyembunyikannya', async () => {
    kode = (await kirim('aisyah', '/lingkar', 'POST')).lingkar.kode
    const u = await kirim('bilal', '/undangan', 'POST', { kode })
    expect(u).toMatchObject({ anggota: ['Aisyah'], penuh: false, sudah: null })
    await kirim('bilal', '/gabung', 'POST', { kode })
    let r = await ambil('aisyah')
    expect(baris(r, 'bilal')).toMatchObject({ nama: 'Bilal', hari: [hariIni()] })
    expect(JSON.stringify(r)).not.toContain('Rahasia')
    await kirim('bilal', '/saya', 'PUT', { sembunyi: true })
    r = await ambil('aisyah')
    expect(baris(r, 'bilal').sembunyi).toBe(true)
    expect(baris(r, 'bilal')).not.toHaveProperty('hari')
    expect(baris(await ambil('bilal'), 'bilal').hari).toEqual([hariIni()])
    expect((await ambil('citra')).teman.map((x) => x.id)).toEqual(['citra'])
  })
  it('paling banyak tujuh orang, dan hanya pembuat yang mengeluarkan; kode lama lalu mati', async () => {
    for (const id of ['citra', 'dani', 'umar', 'zaid', 'hamza']) expect((await kirim(id, '/gabung', 'POST', { kode })).status).toBe(200)
    expect((await kirim('salman', '/gabung', 'POST', { kode })).status).toBe(409)
    expect((await kirim('bilal', '/lingkar/citra', 'DELETE')).status).toBe(403)
    const r = await kirim('aisyah', '/lingkar/hamza', 'DELETE')
    expect(r.lingkar.kode).not.toBe(kode)
    expect((await kirim('hamza', '/gabung', 'POST', { kode })).status).toBe(404)
  })
  it('surat: kalimat siap pakai atau tulisan sendiri, hanya ke teman, satu per teman, hilang setelah dibuka', async () => {
    expect((await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', baris: 'teks bebas' })).status).toBe(400)
    expect((await kirim('aisyah', '/surat', 'POST', { untuk: 'salman', baris: 'mudah' })).status).toBe(400)
    await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', baris: 'mudah' })
    await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', baris: 'ingat' })
    const { surat } = await ambil('bilal')
    expect(surat).toMatchObject([{ dari: 'aisyah', nama: 'Aisyah', baris: 'ingat' }])
    await kirim('citra', `/surat/${surat[0].id}/buka`, 'POST') // bukan miliknya
    for (const isi of [{ teks: '   ' }, { teks: 'a'.repeat(201) }, { teks: 7 }, { teks: 'halo', baris: 'mudah' }]) expect((await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', ...isi })).status).toBe(400)
    expect((await kirim('aisyah', '/surat', 'POST', { untuk: 'salman', teks: 'halo' })).status).toBe(400)
    await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', teks: '  Semangat ya 🤲  ' })
    expect((await ambil('bilal')).surat).toMatchObject([{ baris: '', teks: 'Semangat ya 🤲' }])
    await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', baris: 'ingat' }) // kalimat siap pakai menggantikan tulisan
    expect((await ambil('bilal')).surat).toMatchObject([{ baris: 'ingat', teks: null }])
    expect(await ambil('bilal', '/tanda')).toEqual({ surat: 1 })
    await kirim('bilal', `/surat/${(await ambil('bilal')).surat[0].id}/buka`, 'POST')
    expect(await ambil('bilal', '/tanda')).toEqual({ surat: 0 })
  })
  it('pembuat keluar: diganti anggota terlama, dan suratnya ikut hilang', async () => {
    await kirim('aisyah', '/surat', 'POST', { untuk: 'bilal', baris: 'mudah' })
    await kirim('aisyah', '/lingkar', 'DELETE')
    expect(await ambil('bilal', '/tanda')).toEqual({ surat: 0 })
    expect((await ambil('bilal')).lingkar.pembuat).toBe(true)
    for (const id of ['bilal', 'citra', 'dani', 'umar', 'zaid']) await kirim(id, '/lingkar', 'DELETE')
    expect((await env.UTAMA.prepare('SELECT count(*) AS n FROM lingkar').first()).n).toBe(0)
    await kirim('bilal', '/saya', 'PUT', { sembunyi: false })
  })
})

describe('Cari teman', () => {
  const nyala = (id, jk) => kirim(id, '/jelajah', 'PUT', { jk, dewasa: true })
  it('mati sampai dinyalakan, butuh pernyataan dewasa, dan pilihan ikhwan/akhwat tidak bisa diganti', async () => {
    expect((await f('umar')('/api/teman/jelajah')).status).toBe(403)
    expect((await kirim('umar', '/jelajah', 'PUT', { jk: 'l' })).status).toBe(400)
    await nyala('umar', 'l')
    expect((await nyala('umar', 'p')).status).toBe(400)
  })
  it('hanya menampilkan yang memilih tampil dan sejenis, dengan nama depan saja', async () => {
    await nyala('zaid', 'l'); await nyala('aisyah', 'p')
    const r = await ambil('umar', '/jelajah')
    expect(r.orang).toEqual([{ id: 'zaid', nama: 'Zaid', lewat: null, diikuti: false, mengikuti: false }])
    expect((await ambil('umar', '/jelajah?q=ha')).orang).toEqual([])
    expect((await kirim('umar', '/ikuti/aisyah', 'PUT')).status).toBe(404)
    expect((await kirim('umar', '/ikuti/hamza', 'PUT')).status).toBe(404)
    expect((await kirim('hamza', '/ikuti/zaid', 'PUT')).status).toBe(404) // belum menyalakan
  })
  it('mengikuti satu arah tidak membuka apa pun; saling mengikuti membuka sepekan dan surat', async () => {
    const r = await kirim('umar', '/ikuti/zaid', 'PUT')
    expect(r.teman.map((x) => x.id)).toEqual(['umar'])
    expect(r.menunggu).toEqual([{ id: 'zaid', nama: 'Zaid' }])
    const z = await ambil('zaid')
    expect(z.pengikut).toEqual([{ id: 'umar', nama: 'Umar' }])
    expect(z.teman.map((x) => x.id)).toEqual(['zaid'])
    expect((await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'mudah' })).status).toBe(400)
    const b = await kirim('zaid', '/ikuti/umar', 'PUT')
    expect(baris(b, 'umar').hari).toEqual([hariIni()])
    expect((await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'mudah' })).status).toBe(200)
    const c = await kirim('zaid', '/ikuti/umar', 'DELETE')
    expect(c.teman.map((x) => x.id)).toEqual(['zaid'])
    expect(c.surat).toEqual([])
    await kirim('zaid', '/ikuti/umar', 'PUT')
    expect((await ambil('zaid')).surat).toEqual([])
  })
  it('blokir memutus dua arah dan menyembunyikan keduanya; tiga pelapor menyembunyikan dari pencarian', async () => {
    const r = await kirim('zaid', '/blokir/umar', 'PUT', { lapor: true })
    expect(r.teman.map((x) => x.id)).toEqual(['zaid'])
    expect(r.pengikut).toEqual([])
    expect((await ambil('umar', '/jelajah')).orang).toEqual([])
    expect((await kirim('umar', '/ikuti/zaid', 'PUT')).status).toBe(404)
    for (const id of ['hamza', 'salman']) await kirim(id, '/blokir/umar', 'PUT', { lapor: true })
    await nyala('dani', 'l')
    expect((await ambil('dani', '/jelajah')).orang.map((x) => x.id)).toEqual(['zaid'])
    // Yang dilaporkan tiga orang juga tidak bisa mencari atau mengikuti orang baru.
    expect((await ambil('umar', '/jelajah')).orang).toEqual([])
    expect((await kirim('umar', '/ikuti/dani', 'PUT')).status).toBe(404)
  })
})
