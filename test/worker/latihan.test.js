import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { buatKartuLengkap, idBaru, kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin'), korea = sebagai('korea')
const jawab = (siapa, kartuId, hasil, waktu, kunci = idBaru()) => kirimJson(siapa, '/api/latihan/jawab', 'POST', { kunci, kartu_id: kartuId, hasil, ...(waktu ? { waktu } : {}) })
const sesi = async (siapa) => (await siapa('/api/latihan/sesi')).json()
const sekarangMinus = (jam) => new Date(Date.now() - jam * 3600_000).toISOString()

describe('Sesi latihan', () => {
  it('kartu tanpa bentuk benar tidak masuk latihan; hanya kartu sendiri', async () => {
    await buatKartuLengkap(env, 'lain', 2, { status: 'belum' })
    const milikLain = await buatKartuLengkap(env, 'lain', 1)
    const s = await sesi(lain)
    expect(s.kartu.map((k) => k.id)).toEqual(milikLain)
    expect((await sesi(korea)).kartu).toEqual([])
    expect(s.kartu[0]).toMatchObject({ baru: true, tingkat: 0, bentuk: expect.any(Array), konteks: { idx: [1] } })
  })
  it('maksimal 10 kartu per sesi dan 5 baru; kartu berikutnya menunggu besok', async () => {
    const ids = await buatKartuLengkap(env, 'korea', 12)
    const s = await sesi(korea)
    expect(s.kartu.length).toBe(5) // semuanya baru: batas 5
    expect(s.kartu.map((k) => k.id)).toEqual(ids.slice(0, 5))
    for (const k of s.kartu) await jawab(korea, k.id, 'ingat')
    expect((await sesi(korea)).kartu).toEqual([]) // kuota baru hari ini habis, yang dijawab sudah dijadwalkan besok
  })
  it('hanya peserta yang berlatih', async () => {
    expect((await ustadz('/api/latihan/sesi')).status).toBe(403)
    expect((await admin('/api/latihan/sesi')).status).toBe(403)
  })
})

describe('Jadwal ulang', () => {
  it('Ingat menaikkan tingkat dan menjadwal 1, 3, 7 hari; Lupa kembali ke 1 hari', async () => {
    const [k] = await buatKartuLengkap(env, 'dito', 1)
    let r = (await (await jawab(dito, k, 'ingat')).json()).hasil[0]
    expect(r.tingkat).toBe(1)
    const jatuh = async () => (await env.UTAMA.prepare('SELECT tingkat, jatuh_tempo FROM jadwal WHERE orang_id = ? AND kartu_id = ?').bind('dito', k).first())
    const hari = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10)
    expect((await jatuh()).jatuh_tempo).toBe(hari(1)) // WIB: tanggal lokal hari ini + 1 (selisih zona ≤ 1 hari terhadap UTC; lihat uji zona di bawah)
    r = (await (await jawab(dito, k, 'ingat')).json()).hasil[0]
    expect(r.tingkat).toBe(2)
    r = (await (await jawab(dito, k, 'ingat')).json()).hasil[0]
    expect(r.tingkat).toBe(3)
    r = (await (await jawab(dito, k, 'lupa')).json()).hasil[0]
    expect(r).toMatchObject({ tingkat: 1 })
  })
  it('kartu yang dilupakan muncul lagi keesokan harinya', async () => {
    const [k] = await buatKartuLengkap(env, 'lain', 1)
    // dijawab "kemarin" (jam lokal kemarin siang): jatuh tempo = hari ini
    const kemarin = sekarangMinus(30)
    await jawab(lain, k, 'lupa', kemarin)
    expect((await sesi(lain)).kartu.some((c) => c.id === k)).toBe(true)
    await jawab(lain, k, 'ingat') // hari ini: tingkat 2 -> 3 hari
    expect((await sesi(lain)).kartu.some((c) => c.id === k)).toBe(false)
  })
  it('jawaban yang dikirim ulang (kunci sama) tidak menggandakan atau mengubah jadwal', async () => {
    const [k] = await buatKartuLengkap(env, 'dito', 1)
    const kunci = idBaru()
    const a = await (await jawab(dito, k, 'ingat', undefined, kunci)).json()
    const b = await (await jawab(dito, k, 'lupa', undefined, kunci)).json() // pengulangan dengan isi berbeda diabaikan
    expect(b.hasil[0]).toMatchObject({ ulang: true, hasil: 'ingat', tingkat: a.hasil[0].tingkat })
    expect((await env.UTAMA.prepare('SELECT COUNT(*) AS n FROM latihan_riwayat WHERE kunci = ?').bind(kunci).first()).n).toBe(1)
  })
  it('jawaban tertunda (offline) dikirim berkelompok dan memakai waktu aslinya; yang lebih lama tidak menimpa yang lebih baru', async () => {
    const [k] = await buatKartuLengkap(env, 'dito', 1)
    const baru = await kirimJson(dito, '/api/latihan/jawab', 'POST', { jawaban: [
      { kunci: idBaru(), kartu_id: k, hasil: 'ingat', waktu: sekarangMinus(1) },
      { kunci: idBaru(), kartu_id: k, hasil: 'lupa', waktu: sekarangMinus(5) }, // lebih lama, tiba belakangan
      { kunci: idBaru(), kartu_id: 'tidak-ada', hasil: 'ingat' },
    ] })
    const { hasil } = await baru.json()
    expect(hasil.length).toBe(3)
    expect(hasil[2].galat).toBeTruthy()
    const j = await env.UTAMA.prepare('SELECT tingkat FROM jadwal WHERE orang_id = ? AND kartu_id = ?').bind('dito', k).first()
    expect(j.tingkat).toBe(1) // dari "ingat" yang lebih baru
  })
  it('kartu milik orang lain tidak bisa dijawab', async () => {
    const [k] = await buatKartuLengkap(env, 'dito', 1)
    expect((await jawab(lain, k, 'ingat')).status).toBe(404)
  })
})

describe('Zona waktu: hari mengikuti peserta', () => {
  it('instan yang sama menjatuhkan jadwal pada tanggal berbeda di WIB dan Korea', async () => {
    const [kD] = await buatKartuLengkap(env, 'dito', 1)
    const [kK] = await buatKartuLengkap(env, 'korea', 1)
    // Dua jam yang lalu bila sekarang antara 17.00–19.00 UTC bisa beda tanggal; gunakan instan tetap di batas: pilih waktu terbaru yang 16.30 UTC dalam 7 hari terakhir
    const t = new Date(); t.setUTCHours(16, 30, 0, 0); if (t.getTime() > Date.now()) t.setUTCDate(t.getUTCDate() - 1)
    await jawab(dito, kD, 'ingat', t.toISOString())
    await jawab(korea, kK, 'ingat', t.toISOString())
    const ymd = (d) => d.toISOString().slice(0, 10)
    const hari = (n) => ymd(new Date(t.getTime() + n * 86400000))
    const j = (o, k) => env.UTAMA.prepare('SELECT jatuh_tempo FROM jadwal WHERE orang_id = ? AND kartu_id = ?').bind(o, k).first()
    expect((await j('dito', kD)).jatuh_tempo).toBe(hari(1)) // 23.30 WIB: tanggal UTC yang sama
    expect((await j('korea', kK)).jatuh_tempo).toBe(hari(2)) // 01.30 KST: sudah hari berikutnya
    const r = await env.UTAMA.prepare('SELECT tanggal FROM latihan_riwayat WHERE kartu_id = ?').bind(kK).first()
    expect(r.tanggal).toBe(hari(1))
  })
})

describe('Ringkasan dan ulangan bebas', () => {
  it('ustadz melihat ringkasan, bukan jawaban per kartu; peserta lain tidak melihat milik orang', async () => {
    const [k] = await buatKartuLengkap(env, 'lain', 1)
    await jawab(lain, k, 'ingat')
    const r = await (await ustadz('/api/ustadz/latihan')).json()
    const baris = r.find((x) => x.id === 'lain')
    expect(baris.hari_berlatih_7).toBeGreaterThanOrEqual(1)
    expect(JSON.stringify(r)).not.toMatch(/kartu_id|hasil"|konteks|bentuk/)
    expect((await dito('/api/ustadz/latihan')).status).toBe(403)
    expect((await admin('/api/ustadz/latihan')).status).toBe(403)
  })
  it('ulangan bebas tidak mengubah jadwal dan tidak butuh jatuh tempo', async () => {
    await buatKartuLengkap(env, 'korea', 1)
    const sebelum = await env.UTAMA.prepare('SELECT COUNT(*) AS n FROM jadwal WHERE orang_id = ?').bind('korea').first()
    const b = await (await korea('/api/latihan/bebas')).json()
    expect(b.kartu.length).toBeGreaterThan(0) // contoh acak maks. 10 kartu milik sendiri, termasuk yang belum jatuh tempo
    expect(b.kartu.length).toBeLessThanOrEqual(10)
    expect((await env.UTAMA.prepare('SELECT COUNT(*) AS n FROM jadwal WHERE orang_id = ?').bind('korea').first()).n).toBe(sebelum.n)
  })
  it('beranda menawarkan latihan bila ada kartu', async () => {
    await buatKartuLengkap(env, 'lain', 1)
    expect((await (await lain('/api/beranda')).json()).tindakan.some((t) => t.jenis === 'latihan')).toBe(true)
  })
})
