import { afterEach, describe, expect, it, vi } from 'vitest'
import { berkasSumber, KAMUS_EN, periksa } from '../../scripts/cari-teks.mjs'
import { galat } from '../../worker/util.js'
import { isikan, pasangKamus, t, teksGalat, terjemahkan, tj } from '../../src/bahasa/index.js'
import { imbuhan, KODE_IMBUHAN, PELAKU } from '../../src/lib/mufradat/imbuhan.js'
import INTI from '../../data/mufradat/inti.json'
import INTI_EN from '../../data/mufradat/inti-en.json'
import PAHAMI from '../../data/mufradat/pahami.json'
import PERJALANAN from '../../data/sirah/perjalanan.json'

const KAMUS = KAMUS_EN()
const SIRAH = Object.values(import.meta.glob('../../data/sirah/*.json', { eager: true, import: 'default' }))
const lubang = (s) => [...new Set([...s.matchAll(/\{(\w+)/g)].map((m) => m[1]))].sort()
/** Semua teks satu berkas isi yang memakai huruf Latin dan tidak ada di kamus. */
const kurang = (x) => { const r = []; terjemahkan(x, (s) => { if (/\p{Script=Latin}{2}/u.test(s) && !(s in KAMUS)) r.push(s); return s }); return r }

afterEach(() => pasangKamus({}))

describe('t dan tj', () => {
  it('tanpa kamus: teks Indonesia apa adanya, isinya disisipkan', () => {
    expect(t('Simpan')).toBe('Simpan')
    expect(t('{n} kata', { n: 3 })).toBe('3 kata')
    expect(isikan('{a} {b}', { a: 1 })).toBe('1 {b}')
  })
  it('dengan kamus: terjemahan, tunggal dan jamak', () => {
    pasangKamus({ '{n} kata': '{n} {n|word|words}' })
    expect([t('{n} kata', { n: 1 }), t('{n} kata', { n: 2 }), t('belum ada')]).toEqual(['1 word', '2 words', 'belum ada'])
  })
  it('tj menyisipkan elemen di tempatnya', () => {
    const el = {}
    expect(tj('Masuk sebagai {nama}.', { nama: el })).toEqual(['Masuk sebagai ', el, '.'])
  })
  it('galat server diterjemahkan dari polanya', async () => {
    const d = await galat(400, 'Maks {n} MB', { n: 5 }).json()
    expect(d.galat).toBe('Maks 5 MB')
    pasangKamus({ 'Maks {n} MB': 'Max {n} MB' })
    expect(teksGalat(d, 400)).toBe('Max 5 MB')
    expect(teksGalat(null, 500)).toBe('HTTP 500')
  })
})

describe('Bahasa bawaan', () => {
  const muat = async (tersimpan) => {
    vi.resetModules()
    vi.stubGlobal('document', {})
    vi.stubGlobal('localStorage', { getItem: () => tersimpan })
    const m = await import('../../src/bahasa/index.js')
    vi.unstubAllGlobals()
    return m.bahasa
  }
  it('di browser Inggris, kecuali sudah memilih Indonesia', async () => {
    expect([await muat(null), await muat('id'), await muat('en'), await muat('xx')]).toEqual(['en', 'id', 'en', 'en'])
  })
})

describe('Kamus Inggris lengkap', () => {
  const hasil = [...berkasSumber('src'), ...berkasSumber('worker')].map(periksa)
  it('tidak ada teks tampilan yang belum lewat t()', () => expect(hasil.flatMap((h) => h.lolos)).toEqual([]))
  it('semua teks di kode ada di kamus', () => expect(hasil.flatMap((h) => h.kunci).filter((k) => !(k.teks in KAMUS))).toEqual([]))
  it('isi Sirah dan Pahami Surah', () => {
    expect(SIRAH.length).toBeGreaterThan(10)
    expect([PERJALANAN, ...SIRAH].flatMap(kurang)).toEqual([])
    expect(kurang({ ...PAHAMI, _asal: '' })).toEqual([])
  })
  it('imbuhan dan pelaku', () => {
    const teks = new Set([...Object.values(PELAKU), ...KODE_IMBUHAN.flatMap((k) => [imbuhan(k, 'هُ').arti, imbuhan(k, 'تَ').arti])])
    expect([...teks].filter((x) => !(x in KAMUS))).toEqual([])
  })
  it('kata inti: semua lema punya arti Inggris', () => {
    expect(Object.keys(INTI_EN.kata).sort()).toEqual(Object.keys(INTI.kata).sort())
    expect(Object.values(INTI_EN.kata).filter((x) => !x?.trim())).toEqual([])
  })
  it('ﷺ tidak hilang di terjemahan', () => {
    const n = (x) => x.split('ﷺ').length - 1
    expect(Object.entries(KAMUS).filter(([k, v]) => n(v) < n(k)).map(([, v]) => v)).toEqual([])
  })
  it('sisipan {nama} sama dengan aslinya, dan tidak ada terjemahan kosong', () => {
    // Kata bersisipan jamak boleh memakai n tambahan yang dikirim kode.
    const beda = Object.entries(KAMUS).filter(([k, v]) => !v.trim() || lubang(k).join() !== lubang(v).join())
    expect(beda.map(([k]) => k)).toEqual(['ayat {rentang}'])
  })
})
