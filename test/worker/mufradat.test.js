import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { tambahHari } from '../../src/lib/waktu.js'
import { satuanSurah } from '../../src/lib/mufradat/urai.js'
import { idBaru, kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), budi = sebagai('budi'), korea = sebagai('korea'), tanpa = sebagai(null)
const selesai = (f, isi) => kirimJson(f, '/api/mufradat/selesai', 'POST', { kunci: idBaru().replace(/[^A-Za-z0-9_-]/g, ''), waktu: new Date().toISOString(), ...isi })
const saya = async (f) => (await f('/api/mufradat/saya')).json()
// Data uji: huruf polos dan arti buatan, bukan teks Al-Qur'an.
const DATA = { surah: 114, ayat: [{ a: 1, terjemah: 'terjemah uji', kata: [{ p: 1, ar: 'ابت', arti: 'arti satu' }, { p: 2, ar: 'ثجح', arti: 'arti dua' }] }], sumber: {} }

describe('Data surah', () => {
  it('tanpa kunci Quran Foundation: 503 dengan pesan jelas, juga tanpa akun', async () => {
    expect((await tanpa('/api/mufradat/surah/113')).status).toBe(503)
    for (const j of ['saya', 'bonus?kata=79:2:1']) expect((await tanpa(`/api/mufradat/${j}`)).status).toBe(401)
    const r = await dito('/api/mufradat/surah/113')
    expect(r.status).toBe(503)
    expect((await r.json()).galat).toMatch(/kunci Quran Foundation/)
    expect((await dito('/api/mufradat/surah/115')).status).toBe(400)
  })
  it('dari cache bila sudah ada', async () => {
    await env.UTAMA.prepare('INSERT OR REPLACE INTO mufradat_surah (surah, data) VALUES (114, ?)').bind(JSON.stringify(DATA)).run()
    const r = await budi('/api/mufradat/surah/114')
    expect(r.status).toBe(200)
    const d = await r.json()
    expect(d).toMatchObject(DATA)
    expect(d.ayat[0].kata[0].u).toEqual([{ lema: 'قالَ', dasar: 'قالَ', arti: 'berkata' }]) // uraian kata ditempelkan Worker
  })
  it('data tersimpan berejaan lama dikirim tanpa mim kecil', async () => {
    const lama = { ...DATA, surah: 112, ayat: [{ ...DATA.ayat[0], kata: [{ p: 1, ar: 'اب\u064C\u06ED', arti: 'arti satu' }] }] }
    await env.UTAMA.prepare('INSERT OR REPLACE INTO mufradat_surah (surah, data) VALUES (112, ?)').bind(JSON.stringify(lama)).run()
    expect((await (await budi('/api/mufradat/surah/112?e=2')).json()).ayat[0].kata[0].ar).toBe('اب\u065E')
    await env.UTAMA.prepare('DELETE FROM mufradat_surah WHERE surah = 112').run()
  })
  it('bahasa Inggris: arti Inggris, arti Indonesia tetap ikut supaya kunci progres sama', async () => {
    const en = { ...DATA, ayat: [{ a: 1, terjemah: 'test translation', kata: [{ p: 1, ar: 'ابت', arti: 'meaning one', asal: 'arti satu' }, { p: 2, ar: 'ثجح', arti: 'meaning two', asal: 'arti dua' }] }] }
    await env.UTAMA.prepare("INSERT OR REPLACE INTO mufradat_surah_bahasa (surah, bahasa, data) VALUES (114, 'en', ?)").bind(JSON.stringify(en)).run()
    const [id, d] = await Promise.all(['', '?b=en'].map(async (q) => (await budi('/api/mufradat/surah/114' + q)).json()))
    expect(d.ayat[0]).toMatchObject({ terjemah: 'test translation', kata: [{ arti: 'meaning one', asal: 'arti satu' }, {}] })
    expect(d.ayat[0].kata[0].u[0]).toMatchObject({ arti: 'to say', asal: 'berkata' })
    expect(satuanSurah(d).map((s) => s.kunci)).toEqual(satuanSurah(id).map((s) => s.kunci))
    expect(satuanSurah(d).map((s) => s.arti)).not.toEqual(satuanSurah(id).map((s) => s.arti))
    const k = await (await budi('/api/mufradat/kartu/114:1:1?b=en')).json()
    expect(JSON.stringify(k)).toContain('meaning one')
  })
})

describe('Surah salat', () => {
  it('null sebelum memilih; pilihan disimpan per orang; daftar rusak ditolak; perlu masuk', async () => {
    const simpan = (f, surah) => kirimJson(f, '/api/mufradat/salat', 'PUT', { surah })
    expect((await saya(korea)).salat).toBeNull()
    expect((await (await simpan(korea, [1, 112, 67, 112])).json()).salat).toEqual([112, 67])
    expect((await (await simpan(korea, [])).json()).salat).toEqual([])
    expect((await saya(budi)).salat).toBeNull()
    for (const x of [null, [0], ['112']]) expect((await simpan(korea, x)).status).toBe(400)
    expect((await simpan(tanpa, [112])).status).toBe(401)
  })
})

describe('Profil dan progres', () => {
  it('profil kosong lalu disimpan; pilihan harus bagian yang ada', async () => {
    expect((await saya(korea)).profil).toBeNull()
    expect((await kirimJson(korea, '/api/mufradat/profil', 'PUT', { target: 'aneh' })).status).toBe(400)
    expect((await kirimJson(korea, '/api/mufradat/profil', 'PUT', { target: 'rutin', pilihan: 's999a1-2' })).status).toBe(400)
    const r = await (await kirimJson(korea, '/api/mufradat/profil', 'PUT', { target: 'tekun', dengar: true, pilihan: 's112a1-4' })).json()
    expect(r.profil).toEqual({ target: 'tekun', dengar: true, pilihan: 's112a1-4', target_xp: 30 })
  })
  it('pelajaran selesai: XP, istiqamah, tingkat kata, idempoten', async () => {
    const isi = { kunci: 'kunciUjiPelajaran01', jenis: 'pelajaran', pelajaran: 's114a1-6~1', kata: [{ kunci: 'ابت|arti satu', lokasi: '114:1:1', benar: true }, { kunci: 'ثجح|arti dua', lokasi: '114:1:2', benar: false }] }
    expect((await kirimJson(dito, '/api/mufradat/selesai', 'POST', isi)).status).toBe(200)
    const ulang = await (await kirimJson(dito, '/api/mufradat/selesai', 'POST', isi)).json()
    expect(ulang.hasil[0].ulang).toBe(true)
    const s = await saya(dito)
    expect(s.xp_hari_ini).toBe(10) // ada salah: tanpa bonus
    expect(s.istiqamah).toBe(1)
    expect(s.selesai).toContain('s114a1-6~1')
    expect(s.kata['ابت|arti satu']).toMatchObject({ t: 1, l: '114:1:1' })
    expect(s.kata['ثجح|arti dua'].t).toBe(1)
    expect(s.kata['ثجح|arti dua'].j > s.hari_ini).toBe(true)
    // Progres tidak terlihat oleh orang lain.
    expect((await saya(budi)).kata).toEqual({})
  })
  it('bagian tuntas tercatat; jawaban lama tidak menimpa yang baru', async () => {
    await selesai(korea, { jenis: 'murajaah', kata: [{ kunci: 'x|y', lokasi: '1:1:1', benar: true }], bagian_tuntas: 's1a1-7' })
    await env.UTAMA.prepare("UPDATE mufradat_kata SET jatuh_tempo = '2020-01-01' WHERE orang_id = 'korea' AND kunci = 'x|y'").run()
    await selesai(korea, { jenis: 'murajaah', kata: [{ kunci: 'x|y', lokasi: '1:1:1', benar: true }] })
    await selesai(korea, { jenis: 'murajaah', waktu: new Date(Date.now() - 86400000).toISOString(), kata: [{ kunci: 'x|y', lokasi: '1:1:1', benar: false }] })
    const s = await saya(korea)
    expect(s.tuntas).toEqual(['s1a1-7'])
    expect(s.kata['x|y'].t).toBe(2)
    expect(s.xp_hari_ini).toBe(20)
  })
  it('murajaah sebelum jatuh tempo: benar tidak menaikkan tingkat, salah menurunkan', async () => {
    const sebelum = (await saya(korea)).kata['x|y']
    expect(sebelum.j > (await saya(korea)).hari_ini).toBe(true)
    await selesai(korea, { jenis: 'murajaah', kata: [{ kunci: 'x|y', lokasi: '1:1:1', benar: true }] })
    const sesudah = (await saya(korea)).kata['x|y']
    expect(sesudah).toMatchObject({ t: sebelum.t, j: sebelum.j })
    expect(sesudah.w >= sebelum.w).toBe(true)
    await selesai(korea, { jenis: 'murajaah', kata: [{ kunci: 'x|y', lokasi: '1:1:1', benar: false }] })
    expect((await saya(korea)).kata['x|y'].t).toBe(sebelum.t - 1)
  })
  it('isian tidak sah ditolak', async () => {
    expect((await selesai(dito, { jenis: 'pelajaran', pelajaran: '../x', kata: [] })).status).toBe(400)
    expect((await selesai(dito, { jenis: 'lain', kata: [] })).status).toBe(400)
  })
})

describe('Tes penempatan Al-Fatihah', () => {
  const kataTes = (benar) => Array.from({ length: 10 }, (_, i) => ({ kunci: `uji${i}|arti ${i}`, lokasi: `1:${1 + (i % 7)}:${1 + i}`, benar: i < benar }))
  it('tidak lulus: skor tercatat, Al-Fatihah belum tuntas, kata tidak masuk jadwal', async () => {
    const r = await selesai(budi, { jenis: 'penempatan', kata: kataTes(7), bagian_tuntas: 's1a1-7' })
    expect(r.status).toBe(200)
    const s = await saya(budi)
    expect(s.penempatan).toMatchObject({ benar: 7, jumlah: 10 })
    expect(s.tuntas).not.toContain('s1a1-7')
    expect(s.kata).toEqual({})
    expect(s.xp_hari_ini).toBe(10)
  })
  it('lulus (8 dari 10): Al-Fatihah tuntas dan kata masuk murajaah', async () => {
    await selesai(budi, { jenis: 'penempatan', kata: kataTes(8) })
    const s = await saya(budi)
    expect(s.penempatan).toMatchObject({ benar: 8, jumlah: 10 })
    expect(s.tuntas).toContain('s1a1-7')
    expect(Object.keys(s.kata)).toHaveLength(10)
    expect(s.kata['uji9|arti 9'].j > s.hari_ini).toBe(true)
  })
  it('hanya kata Al-Fatihah dan tepat 10 soal yang dihitung', async () => {
    const luar = kataTes(10).map((k) => ({ ...k, lokasi: '2:1:1' }))
    await selesai(korea, { jenis: 'penempatan', kata: luar })
    expect((await saya(korea)).penempatan).toMatchObject({ benar: 0, jumlah: 0 })
    expect((await selesai(korea, { jenis: 'penempatan', kata: [...kataTes(10), ...kataTes(1)] })).status).toBe(400)
  })
})

describe('Kartu Kata dan kata bonus', () => {
  // Surah 79 dengan huruf uji; akar kata 79:2:1 hanya ada di ayat itu, akar kata 79:1:1 ada juga di surah lain.
  const isiSurah = (surah, ayat) => env.UTAMA.prepare('INSERT OR REPLACE INTO mufradat_surah (surah, data) VALUES (?, ?)').bind(surah, JSON.stringify({ surah, ayat, sumber: {} })).run()
  const ayatUji = (a) => ({ a, terjemah: `terjemah uji ${a}`, kata: [{ p: 1, ar: 'ابت', arti: `arti ${a}a` }, { p: 2, ar: 'ثجح', arti: `arti ${a}b` }] })
  it('kartu: terbuka tanpa akun, lokasi diperiksa, akar dan ayat asal tampil', async () => {
    await isiSurah(79, [ayatUji(1), ayatUji(2)])
    expect((await tanpa('/api/mufradat/kartu/79:2:1')).status).toBe(200)
    expect((await dito('/api/mufradat/kartu/115:1:1')).status).toBe(400)
    expect((await dito('/api/mufradat/kartu/79:9:1')).status).toBe(404)
    const r = await dito('/api/mufradat/kartu/79:2:1')
    expect(r.headers.get('cache-control')).toMatch(/max-age/)
    const k = await r.json()
    expect(k).toMatchObject({ arti: 'arti 2a', terjemah: 'terjemah uji 2', akar: 'نشط', contoh: [], kurang: false })
    expect(k.mirip[0].map((x) => x.lokasi)).toEqual(['79:2:1', '79:1:1'])
  })
  it('mirip: terbuka tanpa akun, lokasi diperiksa, pasangan untuk kata sesi', async () => {
    expect((await tanpa('/api/mufradat/mirip?kata=79:2:1')).status).toBe(200)
    expect((await dito('/api/mufradat/mirip?kata=x')).status).toBe(400)
    const { pasangan } = await (await dito('/api/mufradat/mirip?kata=79:2:1,1:1:3')).json()
    expect(pasangan.map((x) => [x.untuk, ...x.kata.map((k) => k.lokasi)])).toEqual([['79:2:1', '79:2:1', '79:1:1']])
  })
  it('contoh belum bisa dimuat (tanpa kunci): kartu tetap tampil dan tidak disimpan di cache', async () => {
    const r = await dito('/api/mufradat/kartu/79:1:1')
    expect(r.status).toBe(200)
    expect(r.headers.get('cache-control') ?? '').not.toMatch(/max-age/)
    expect(await r.json()).toMatchObject({ akar: 'نزع', kurang: true })
  })
  it('kata seakar: kata intinya ditawarkan dari akar yang sama, lalu tidak lagi setelah dipelajari', async () => {
    expect((await dito('/api/mufradat/bonus?kata=x')).status).toBe(400)
    const minta = async () => (await (await dito('/api/mufradat/bonus?kata=79:2:1')).json()).bonus
    const [b, ...lain] = await minta()
    // Tanpa akun: kata yang sudah dikenal dikirim dari perangkat.
    const tamu = async (dikenal) => (await (await kirimJson(tanpa, '/api/mufradat/bonus', 'POST', { kata: ['79:2:1'], dikenal })).json()).bonus
    expect(await tamu([])).toEqual([b])
    expect(await tamu([{ kunci: b.kunci, lokasi: b.lokasi }])).toEqual([])
    expect((await kirimJson(tanpa, '/api/mufradat/bonus', 'POST', { kata: [1] })).status).toBe(400)
    expect(lain).toEqual([])
    expect(b).toMatchObject({ lokasi: '79:2:2', arti: 'dengan lemah lembut', satuan: true, dari: '79:2:1' })
    await selesai(dito, { jenis: 'pelajaran', pelajaran: 's79a1-2~1', kata: [{ kunci: b.kunci, lokasi: b.lokasi, benar: true }] })
    const s = await saya(dito)
    expect(s.kata[b.kunci]).toMatchObject({ t: 1, l: '79:2:2' })
    expect(s.kata[b.kunci].j > s.hari_ini).toBe(true)
    expect(await minta()).toEqual([])
  })
})

describe('Pahami Surah', () => {
  it('pengulangan berjarak: jarak memanjang bila benar, kembali ke besok bila salah; id asing dan jawaban terlambat diabaikan', async () => {
    const jawab = (benar, lain = {}) => selesai(korea, { jenis: 'murajaah', kata: [], pahami: [{ id: '78-1', benar }, { id: 'asing', benar }], ...lain })
    const keadaan = async () => (await saya(korea)).pahami
    const hariIni = (await saya(korea)).hari_ini
    const majukan = () => env.UTAMA.prepare("UPDATE mufradat_pahami SET jatuh_tempo = '2020-01-01' WHERE orang_id = 'korea'").run()
    await jawab(true)
    expect(await keadaan()).toEqual({ '78-1': { t: 1, j: tambahHari(hariIni, 1) } })
    await jawab(false, { waktu: new Date(Date.now() - 3600000).toISOString() })
    expect((await keadaan())['78-1'].j).toBe(tambahHari(hariIni, 1))
    for (const [t, jarak] of [[2, 3], [3, 7], [4, 30], [4, 30]]) {
      await majukan(); await jawab(true)
      expect((await keadaan())['78-1']).toEqual({ t, j: tambahHari(hariIni, jarak) })
    }
    await jawab(false)
    expect((await keadaan())['78-1']).toEqual({ t: 3, j: tambahHari(hariIni, 1) })
    expect((await saya(budi)).pahami).toEqual({})
  })
})
