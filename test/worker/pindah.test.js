import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { catatTamu, pratinjau, ringkasanTamu, TAMU_KOSONG } from '../../src/lib/tamu.js'
import { idBaru, kirimJson, sebagai } from './bantu.js'

const lain = sebagai('lain'), korea = sebagai('korea'), dito = sebagai('dito'), budi = sebagai('budi')
const pindah = (f, isi) => kirimJson(f, '/api/pindah', 'POST', isi)
const saya = async (f) => (await f('/api/mufradat/saya')).json()
const sirah = async (f) => (await f('/api/sirah')).json()
const jamLalu = (n) => new Date(Date.now() - n * 3600000).toISOString()
const pelajaran = (lain = {}) => ({ kunci: idBaru(), waktu: jamLalu(1), jenis: 'pelajaran', pelajaran: 's114a1-6~1', kata: [{ kunci: 'a|satu', lokasi: '114:1:1', benar: true }, { kunci: 'b|dua', lokasi: '114:1:2', benar: false }], ...lain })
const belajar = (...x) => x.reduce(catatTamu, { ...TAMU_KOSONG, profil: { target: 'tekun', dengar: false, pilihan: 's114a1-6' } })

describe('Pindahan progres tanpa akun', () => {
  it('perlu masuk; isian rusak ditolak', async () => {
    expect((await pindah(sebagai(null), {})).status).toBe(401)
    expect((await korea('/api/pindah', { method: 'POST', body: 'x' })).status).toBe(400)
  })
  it('akun kosong langsung terisi: ringkasannya sama dengan di perangkat, waktu surat sirah ikut', async () => {
    const m = { ...belajar(pelajaran({ waktu: jamLalu(49) }), pelajaran({ bagian_tuntas: 's114a1-6', pahami: [{ id: '78-1', benar: true }] })), salat: [112, 67] }
    const waktu = jamLalu(72)
    const r = await pindah(lain, { mufradat: m, sirah: { selesai: ['hijrah-1', 'asing-1'], waktu: { 'hijrah-1': waktu }, ulang: { 'hijrah-1': { t: 2, j: '2026-01-04', w: waktu }, 'asing-1': { t: 2, j: '2026-01-04', w: waktu } } } })
    expect(r.status).toBe(200)
    expect(await saya(lain)).toEqual(ringkasanTamu(m))
    expect((await sirah(lain)).selesai).toEqual(['hijrah-1'])
    expect((await sirah(lain)).ulang).toEqual({ 'hijrah-1': { t: 2, j: '2026-01-04', w: waktu } })
    expect((await env.UTAMA.prepare("SELECT waktu FROM sirah_surat WHERE orang_id = 'lain'").first()).waktu).toBe(waktu)
    // Kiriman ulang (jawaban pertama tidak sampai) tidak bertanya dan tidak menggandakan.
    const versi = (await sirah(lain)).versi
    expect((await pindah(lain, { mufradat: m, sirah: { selesai: ['hijrah-1'] } })).status).toBe(200)
    expect((await sirah(lain)).versi).toBe(versi)
  })
  it('akun berisi: 409 dengan pratinjau dan tidak ada yang berubah; ganti: true menggantinya', async () => {
    await kirimJson(korea, '/api/mufradat/profil', 'PUT', { target: 'ringan' })
    await kirimJson(korea, '/api/mufradat/selesai', 'POST', pelajaran({ kata: [{ kunci: 'lama|lama', lokasi: '1:1:1', benar: true }], bagian_tuntas: 's1a1-7' }))
    await kirimJson(korea, '/api/sirah', 'POST', { selesai: ['terang-1', 'terang-2'] })
    await kirimJson(korea, '/api/tilawah', 'POST', { buka: ['2:1'] })
    const awal = await saya(korea)
    const m = belajar(pelajaran()), isi = { mufradat: m, sirah: { selesai: ['hijrah-1'] }, tilawah: { buka: ['1:1', 'asing'], waktu: {} } }
    const r = await pindah(korea, isi)
    expect(r.status).toBe(409)
    const { akun } = await r.json()
    expect(akun).toMatchObject({ kata: 1, pelajaran: 1, tuntas: ['s1a1-7'], istiqamah: 1, sirah: 2, tafsir: 1 })
    expect(Object.keys(akun).sort()).toEqual(Object.keys(pratinjau({ ringkasan: ringkasanTamu(m), sirah: [], tafsir: [] })).sort())
    expect(await saya(korea)).toEqual(awal)
    expect((await sirah(korea)).versi).toBeNull()

    expect((await pindah(korea, { ...isi, ganti: true })).status).toBe(200)
    const s = await saya(korea)
    expect(Object.keys(s.kata)).toEqual(['a|satu', 'b|dua'])
    expect(s).toMatchObject({ tuntas: [], profil: { target: 'tekun' } })
    expect((await sirah(korea)).selesai).toEqual(['hijrah-1'])
    expect((await sirah(korea)).versi).toBeTruthy()
    expect(await (await korea('/api/tilawah')).json()).toEqual({ buka: ['1:1'], versi: (await sirah(korea)).versi })
    expect(Object.keys((await saya(lain)).kata)).toHaveLength(2) // akun lain tidak tersentuh
  })
  it('baru memilih target, belum belajar: akun kosong mendapat targetnya, akun berisi tidak berubah', async () => {
    const m = { ...TAMU_KOSONG, profil: { target: 'intens', dengar: true, pilihan: null } }
    expect((await pindah(dito, { mufradat: m, sirah: { selesai: [] } })).status).toBe(200)
    expect((await saya(dito)).profil).toMatchObject({ target: 'intens', dengar: true })
    expect((await pindah(korea, { mufradat: m })).status).toBe(200)
    expect((await saya(korea)).profil.target).toBe('tekun')
  })
  it('baris tidak sah dilewati, waktu masa depan dibatasi, dan ribuan kata tetap masuk', async () => {
    const m = belajar(pelajaran({ waktu: '2999-01-01T00:00:00.000Z' }))
    m.riwayat.push({ ...m.riwayat[0], kunci: idBaru(), jenis: 'aneh' }, null, { ...m.riwayat[0], kunci: idBaru(), xp: 9999 })
    m.kata = { 'x|x': { t: 9, j: '2026-01-01', l: '1:1:1' }, 'y|y': { t: 1, j: 'besok', l: '1:1:1' }, 'z|z': null, ...Object.fromEntries(Array.from({ length: 4500 }, (_, i) => [`k${i}|arti`, { t: 1, j: '2026-01-01', l: '2:1:1', w: jamLalu(1) }])) }
    expect((await pindah(budi, { mufradat: m, sirah: { selesai: 'x' } })).status).toBe(200)
    const s = await saya(budi)
    expect(Object.keys(s.kata)).toHaveLength(4500)
    expect(s).toMatchObject({ istiqamah: 1, xp_hari_ini: 10 })
  })
})
