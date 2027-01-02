import { env } from 'cloudflare:test'
import { beforeAll, describe, expect, it } from 'vitest'
import { tambahHari, tanggalLokal } from '../../src/lib/waktu.js'
import { kirimJson, sebagai } from './bantu.js'

const ORANG = ['aisyah', 'bilal', 'citra', 'dani', 'umar', 'zaid', 'hamza', 'salman']
const f = (id) => sebagai(id)
const ambil = async (id, path = '') => (await f(id)(`/api/teman${path}`)).json()
const kirim = async (id, path, metode, isi) => { const r = await kirimJson(f(id), `/api/teman${path}`, metode, isi ?? {}); return { status: r.status, ...(await r.json()) } }
const hariIni = () => tanggalLokal(Date.now(), 'Asia/Jakarta')
const belajar = (id, tanggal) => env.UTAMA.prepare("INSERT OR IGNORE INTO hari_belajar (orang_id, jenis, tanggal) VALUES (?, 'sirah', ?)").bind(id, tanggal).run()
const satu = (r, id) => r.teman.find((x) => x.id === id)
const ids = (r) => r.orang.map((x) => x.id).sort()
const ok = (id) => kirim(id, '/saya', 'PUT', { tahu: true })

beforeAll(async () => {
  const { sha256 } = await import('../../worker/util.js')
  for (const id of ORANG) {
    await env.UTAMA.prepare('INSERT OR IGNORE INTO orang (id, nama) VALUES (?, ?)').bind(id, `${id[0].toUpperCase()}${id.slice(1)} Rahasia`).run()
    await env.UTAMA.prepare('INSERT OR IGNORE INTO sesi (sha256, orang_id) VALUES (?, ?)').bind(await sha256(`sesi-${id}`), id).run()
    await belajar(id, hariIni())
    await belajar(id, tambahHari(hariIni(), -1))
    await belajar(id, tambahHari(hariIni(), -8)) // di luar sepekan
  }
})

describe('Daftar orang', () => {
  it('belum ada yang tampil sebelum menjawab pemberitahuan, dan yang bersembunyi tidak pernah tampil', async () => {
    expect(await ambil('umar', '/tanda')).toEqual({ surat: 0, tahu: false })
    expect((await ambil('umar', '/jelajah')).orang).toEqual([])
    await ok('umar')
    expect((await ambil('umar', '/jelajah')).orang).toEqual([])
    await ok('zaid'); await ok('aisyah')
    await kirim('hamza', '/saya', 'PUT', { cari: false }) // "Sembunyikan aku"
    expect(await ambil('hamza', '/tanda')).toEqual({ surat: 0, tahu: true })
    const r = await ambil('umar', '/jelajah')
    expect(ids(r)).toEqual(['aisyah', 'zaid'])
    expect(JSON.stringify(r)).not.toContain('Rahasia')
    expect((await ambil('umar', '/jelajah?q=za')).orang).toEqual([{ id: 'zaid', nama: 'Zaid', lewat: null, diikuti: false, mengikuti: false }])
    expect((await ambil('hamza', '/jelajah')).orang).toEqual([])
    expect((await kirim('umar', '/ikuti/hamza', 'PUT')).status).toBe(404)
    expect((await kirim('hamza', '/ikuti/zaid', 'PUT')).status).toBe(404)
    expect((await kirim('umar', '/ikuti/citra', 'PUT')).status).toBe(404) // belum menjawab
  })
  it('mengikuti satu arah tidak membuka apa pun; saling mengikuti membuka hari terakhir dan surat', async () => {
    const r = await kirim('umar', '/ikuti/zaid', 'PUT')
    expect(r.teman).toEqual([])
    expect(r.menunggu).toEqual([{ id: 'zaid', nama: 'Zaid' }])
    const z = await ambil('zaid')
    expect(z.pengikut).toEqual([{ id: 'umar', nama: 'Umar' }])
    expect(z.teman).toEqual([])
    expect((await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'mudah' })).status).toBe(400)
    const b = await kirim('zaid', '/ikuti/umar', 'PUT')
    expect(satu(b, 'umar')).toEqual({ id: 'umar', nama: 'Umar', terakhir: hariIni(), minta: false })
    expect(JSON.stringify(b)).not.toContain(tambahHari(hariIni(), -8))
    await kirim('umar', '/saya', 'PUT', { hari: false })
    expect(satu(await ambil('zaid'), 'umar').terakhir).toBeNull()
    await kirim('umar', '/saya', 'PUT', { hari: true })
  })
  it('surat: kalimat siap pakai atau tulisan sendiri, hanya ke teman, satu per teman, hilang setelah dibuka', async () => {
    expect((await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'teks bebas' })).status).toBe(400)
    await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'mudah' })
    await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'ingat' })
    const { surat } = await ambil('zaid')
    expect(surat).toMatchObject([{ dari: 'umar', nama: 'Umar', baris: 'ingat' }])
    await kirim('citra', `/surat/${surat[0].id}/buka`, 'POST') // bukan miliknya
    for (const isi of [{ teks: '   ' }, { teks: 'a'.repeat(201) }, { teks: 7 }, { teks: 'halo', baris: 'mudah' }]) expect((await kirim('umar', '/surat', 'POST', { untuk: 'zaid', ...isi })).status).toBe(400)
    await kirim('umar', '/surat', 'POST', { untuk: 'zaid', teks: '  Semangat ya 🤲  ' })
    expect((await ambil('zaid')).surat).toMatchObject([{ baris: '', teks: 'Semangat ya 🤲' }])
    expect(await ambil('zaid', '/tanda')).toEqual({ surat: 1, tahu: true })
    await kirim('zaid', `/surat/${(await ambil('zaid')).surat[0].id}/buka`, 'POST')
    expect((await ambil('zaid', '/tanda')).surat).toBe(0)
    await kirim('umar', '/surat', 'POST', { untuk: 'zaid', baris: 'mudah' })
    expect((await kirim('zaid', '/ikuti/umar', 'DELETE')).surat).toEqual([])
    await kirim('zaid', '/ikuti/umar', 'PUT')
    expect((await ambil('zaid')).surat).toEqual([])
  })
})

describe('Tautan undangan', () => {
  it('sekali ketuk langsung berteman, juga bagi yang bersembunyi', async () => {
    const { kode } = await ambil('aisyah')
    expect(kode).toMatch(/^[A-Z0-9]{12}$/)
    expect((await ambil('aisyah')).kode).toBe(kode)
    expect(await kirim('hamza', '/undangan', 'POST', { kode })).toMatchObject({ nama: 'Aisyah', sudah: false, sendiri: false })
    const r = await kirim('hamza', '/gabung', 'POST', { kode })
    expect(satu(r, 'aisyah')).toMatchObject({ nama: 'Aisyah', terakhir: hariIni() })
    expect(satu(await ambil('aisyah'), 'hamza')).toBeTruthy()
    expect((await ambil('umar', '/jelajah?q=ha')).orang).toEqual([]) // tetap tersembunyi
    expect((await kirim('aisyah', '/gabung', 'POST', { kode })).status).toBe(400)
    expect((await kirim('hamza', '/gabung', 'POST', { kode: 'AAAAAAAAAAAA' })).status).toBe(404)
  })
  it('yang diblokir tidak bisa memakainya', async () => {
    const { kode } = await ambil('aisyah')
    await kirim('aisyah', '/blokir/hamza', 'PUT', { lapor: false })
    expect((await kirim('hamza', '/gabung', 'POST', { kode })).status).toBe(404)
  })
})

describe('Blokir dan lapor', () => {
  it('memutus dua arah; tiga pelapor menyembunyikan dari daftar dan dari tautan', async () => {
    const r = await kirim('zaid', '/blokir/umar', 'PUT', { lapor: true })
    expect([r.teman, r.pengikut]).toEqual([[], []])
    expect(ids(await ambil('umar', '/jelajah'))).toEqual(['aisyah'])
    expect((await kirim('umar', '/ikuti/zaid', 'PUT')).status).toBe(404)
    for (const id of ['hamza', 'salman']) await kirim(id, '/blokir/umar', 'PUT', { lapor: true })
    await ok('dani')
    expect(ids(await ambil('dani', '/jelajah'))).toEqual(['aisyah', 'zaid'])
    expect((await ambil('umar', '/jelajah')).orang).toEqual([])
    expect((await kirim('umar', '/ikuti/dani', 'PUT')).status).toBe(404)
    expect((await kirim('dani', '/gabung', 'POST', { kode: (await ambil('umar')).kode })).status).toBe(404)
  })
})
