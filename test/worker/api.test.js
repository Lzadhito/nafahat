import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { pecahPotongan, sha256, unggahRekaman } from '../../src/lib/rekam/antrean.js'
import { acak, idBaru, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin'), tanpa = sebagai(null)

async function rekamanUtuh(id, bytes, format = 'audio/mpeg') {
  await unggahRekaman({ id, cara: 'B', bagian: [{ format, bytes }], kirim: dito, jeda: () => 0 })
}

describe('API dasar', () => {
  it('sehat tanpa token', async () => {
    expect((await tanpa('/api/sehat')).status).toBe(200)
  })
  it('saya butuh sesi yang sah', async () => {
    expect((await tanpa('/api/saya')).status).toBe(401)
    expect((await sebagai('palsu')('/api/saya')).status).toBe(401)
    const saya = await (await dito('/api/saya')).json()
    expect(saya).toMatchObject({ id: 'dito', peran: ['peserta', 'admin'] })
  })
})

describe('Potongan idempoten dan penutupan', () => {
  it('potongan ganda disimpan sekali', async () => {
    const id = idBaru()
    await dito(`/api/rekaman/${id}`, { method: 'PUT', body: JSON.stringify({ cara: 'A' }) })
    const p = acak(1000)
    const h = { 'x-sha256': await sha256(p) }
    expect((await dito(`/api/rekaman/${id}/bagian/0/potongan/0`, { method: 'PUT', headers: h, body: p })).status).toBe(200)
    expect((await dito(`/api/rekaman/${id}/bagian/0/potongan/0`, { method: 'PUT', headers: h, body: p })).status).toBe(200)
    const { results } = await env.AUDIO.prepare('SELECT COUNT(*) AS n FROM potongan WHERE rekaman_id = ?').bind(id).all()
    expect(results[0].n).toBe(1)
  })

  it('potongan dengan sidik salah ditolak', async () => {
    const id = idBaru()
    await dito(`/api/rekaman/${id}`, { method: 'PUT', body: JSON.stringify({ cara: 'A' }) })
    const res = await dito(`/api/rekaman/${id}/bagian/0/potongan/0`, { method: 'PUT', headers: { 'x-sha256': 'salah' }, body: acak(10) })
    expect(res.status).toBe(422)
  })

  it('penutupan gagal bila potongan kurang atau sidik beda', async () => {
    const id = idBaru()
    const bytes = acak(1200 * 1024)
    const pot = pecahPotongan(bytes)
    const sidik = await Promise.all(pot.map(sha256))
    await dito(`/api/rekaman/${id}`, { method: 'PUT', body: JSON.stringify({ cara: 'B' }) })
    for (const n of [0, 1]) await dito(`/api/rekaman/${id}/bagian/0/potongan/${n}`, { method: 'PUT', headers: { 'x-sha256': sidik[n] }, body: pot[n] })
    const tutup = (s) => dito(`/api/rekaman/${id}/selesai`, { method: 'POST', body: JSON.stringify({ bagian: [{ format: 'audio/mpeg', jumlah: 3, ukuran: bytes.byteLength, sha256: s, sidik }] }) })
    let res = await tutup(await sha256(bytes))
    expect(res.status).toBe(409)
    expect((await res.json()).masalah.join()).toMatch(/2 dari 3/)
    await dito(`/api/rekaman/${id}/bagian/0/potongan/2`, { method: 'PUT', headers: { 'x-sha256': sidik[2] }, body: pot[2] })
    res = await tutup('0'.repeat(64))
    expect(res.status).toBe(409)
    expect((await res.json()).masalah.join()).toMatch(/sidik berkas beda/)
    res = await tutup(await sha256(bytes))
    expect(await res.json()).toEqual({ utuh: true })
  })
})

describe('Hak akses audio', () => {
  it('tanpa token 401, pihak lain 403, pemilik dan ustadz 200 dengan isi utuh', async () => {
    const id = idBaru()
    const bytes = acak(700 * 1024, 7)
    await rekamanUtuh(id, bytes)
    const jalur = `/api/rekaman/${id}/bagian/0/audio`
    expect((await tanpa(jalur)).status).toBe(401)
    expect((await lain(jalur)).status).toBe(403)
    expect((await lain(`/api/rekaman/${id}`)).status).toBe(403)
    for (const siapa of [dito, ustadz]) {
      const res = await siapa(jalur)
      expect(res.status).toBe(200)
      expect(res.headers.get('content-type')).toBe('audio/mpeg')
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(bytes)
    }
  })
  it('alamat audio dengan token di query string tetap ditolak', async () => {
    const id = idBaru()
    await rekamanUtuh(id, acak(100))
    expect((await tanpa(`/api/rekaman/${id}/bagian/0/audio?token=sesi-dito`)).status).toBe(401)
  })
  it('pihak lain tidak bisa menyisipkan potongan ke rekaman orang lain', async () => {
    const id = idBaru()
    await dito(`/api/rekaman/${id}`, { method: 'PUT', body: JSON.stringify({ cara: 'A' }) })
    expect((await lain(`/api/rekaman/${id}`, { method: 'PUT', body: JSON.stringify({ cara: 'A' }) })).status).toBe(403)
    const p = acak(10)
    expect((await lain(`/api/rekaman/${id}/bagian/0/potongan/0`, { method: 'PUT', headers: { 'x-sha256': await sha256(p) }, body: p })).status).toBe(403)
  })
  it('daftar rekaman: peserta dan admin hanya milik sendiri, ustadz juga setoran yang utuh', async () => {
    const id = idBaru()
    await rekamanUtuh(id, acak(100))
    expect((await (await lain('/api/rekaman')).json()).some((r) => r.id === id)).toBe(false)
    expect((await (await dito('/api/rekaman')).json()).some((r) => r.id === id)).toBe(true)
    expect((await (await admin('/api/rekaman')).json()).some((r) => r.id === id)).toBe(false)
    expect((await (await ustadz('/api/rekaman')).json()).some((r) => r.id === id)).toBe(true)
  })
  it('admin saja (tanpa peran ustadz) tidak bisa memutar rekaman peserta', async () => {
    const id = idBaru()
    await rekamanUtuh(id, acak(100))
    expect((await admin(`/api/rekaman/${id}/bagian/0/audio`)).status).toBe(403)
    expect((await admin(`/api/rekaman/${id}`)).status).toBe(403)
  })
})

describe('Pengiriman tahan putus sinyal', () => {
  it('jaringan putus di tengah: berlanjut, tidak mengirim ulang yang sudah diterima, hasil sama persis', async () => {
    const id = idBaru()
    const bagian = [
      { format: 'audio/mp4', bytes: acak(1300 * 1024, 3), durasiMs: 60000 },
      { format: 'audio/mp4', bytes: acak(300 * 1024, 4), durasiMs: 15000 },
    ]
    // Jaringan palsu: putus total pada panggilan ke-4 s.d. ke-7, dan respons hilang (server sudah menyimpan) pada panggilan ke-9.
    let n = 0
    const unggahanPotongan = []
    const putus = async (path, init) => {
      n++
      if (n >= 4 && n <= 7) throw new TypeError('Failed to fetch')
      const res = await dito(path, init)
      if (/potongan/.test(path)) unggahanPotongan.push(path)
      if (n === 9) throw new TypeError('Network connection lost')
      return res
    }
    // Percobaan pertama menyerah di tengah (seperti HP yang kehilangan sinyal lama)
    await expect(unggahRekaman({ id, cara: 'A', bagian, kirim: putus, percobaanMaks: 2, jeda: () => 0 })).rejects.toThrow(/Jaringan/)
    const sudahDiterima = (await (await dito(`/api/rekaman/${id}/diterima`)).json()).map((r) => `/api/rekaman/${id}/bagian/${r.bagian}/potongan/${r.nomor}`)
    expect(sudahDiterima.length).toBeGreaterThan(0)
    const sebelum = unggahanPotongan.length
    // Sinyal kembali: unggah dilanjutkan
    const hasil = await unggahRekaman({ id, cara: 'A', bagian, kirim: putus, jeda: () => 0 })
    expect(hasil).toEqual({ utuh: true })
    const sesudah = unggahanPotongan.slice(sebelum)
    // Potongan yang sudah diterima server tidak dikirim lagi
    expect(sesudah.filter((p) => sudahDiterima.includes(p))).toEqual([])
    expect(sudahDiterima.length + new Set(sesudah).size).toBe(4)
    for (let b = 0; b < bagian.length; b++) {
      const res = await dito(`/api/rekaman/${id}/bagian/${b}/audio`)
      expect(res.headers.get('x-sha256')).toBe(await sha256(bagian[b].bytes))
      expect(new Uint8Array(await res.arrayBuffer())).toEqual(bagian[b].bytes)
    }
  })
})
