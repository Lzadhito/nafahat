import { env } from 'cloudflare:test'
import { describe, expect, it } from 'vitest'
import { unggahRekaman } from '../../src/lib/rekam/antrean.js'
import { tambahHari } from '../../src/lib/waktu.js'
import { acak, buatHalamanKartu, idBaru, kirimJson, sebagai } from './bantu.js'

const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin')

/** Setoran Dito untuk halaman baru; mengembalikan semua yang dibutuhkan. */
let nomorPekan = 0
async function siapkan() {
  const pekan = tambahHari('2030-01-03', 7 * nomorPekan++)
  const { halaman, kata } = await buatHalamanKartu(env)
  const t = (await (await kirimJson(ustadz, '/api/penugasan', 'PUT', { pekan, penugasan: [{ orang_id: 'dito', halaman_id: halaman }] })).json()).penugasan[0].id
  const rek = idBaru()
  await unggahRekaman({ id: rek, cara: 'B', bagian: [{ format: 'audio/mpeg', bytes: acak(2000, 9), durasiMs: 60000 }], kirim: dito, jeda: () => 0 })
  const s = await (await kirimJson(dito, '/api/setoran', 'POST', { penugasan_id: t, rekaman_id: rek })).json()
  const kor = (await (await ustadz(`/api/setoran/${s.id}/koreksi/mulai`, { method: 'POST' })).json()).id
  return { halaman, kata, setoran: s.id, rek, kor }
}
const ketuk = (kor, kata, waktu = 30000, siapa = ustadz) => kirimJson(siapa, `/api/koreksi/${kor}/kartu`, 'POST', { kata_id: kata, waktu_ms: waktu })

describe('Mulai koreksi', () => {
  it('hanya ustadz; mengubah status setoran; berulang tidak menggandakan', async () => {
    const { setoran, kor } = await siapkan()
    expect((await dito(`/api/setoran/${setoran}/koreksi/mulai`, { method: 'POST' })).status).toBe(403)
    expect((await admin(`/api/setoran/${setoran}/koreksi/mulai`, { method: 'POST' })).status).toBe(403)
    expect((await (await ustadz(`/api/setoran/${setoran}/koreksi/mulai`, { method: 'POST' })).json()).id).toBe(kor)
    const s = await env.UTAMA.prepare('SELECT status, mulai_koreksi FROM setoran WHERE id = ?').bind(setoran).first()
    expect(s.status).toBe('sedang-dikoreksi')
    expect(s.mulai_koreksi).toBeTruthy()
  })
})

describe('Ketuk kata menjadi kartu', () => {
  it('satu ketukan cukup: kartu terbentuk dengan bentuk benar, konteks, posisi waktu mundur 5 detik', async () => {
    const { kor, kata } = await siapkan()
    const r = await ketuk(kor, kata[0], 30000)
    expect(r.status).toBe(201)
    const { kartu, baru } = await r.json()
    expect(baru).toBe(true)
    expect(kartu).toMatchObject({ waktu_ms: 25000, bentuk: ['اَبَ'], bentuk_status: 'lengkap', kategori: null, rujukan: '6:59', ayat: 59 })
    expect(kartu.konteks.gundul).toEqual(['اب', 'ات', 'بث'])
    expect(kartu.konteks.idx).toEqual([0])
    expect((await (await ketuk((await siapkan()).kor, (await buatHalamanKartu(env)).kata[0])).json()).galat).toBeTruthy() // kata dari halaman lain
  })
  it('posisi waktu tidak negatif', async () => {
    const { kor, kata } = await siapkan()
    expect((await (await ketuk(kor, kata[2], 2000)).json()).kartu.waktu_ms).toBe(0)
  })
  it('mengetuk kata yang sudah ditandai membuka kartunya; salah ketuk bisa dibatalkan', async () => {
    const { kor, kata } = await siapkan()
    const a = (await (await ketuk(kor, kata[0])).json()).kartu
    const lagi = await (await ketuk(kor, kata[0], 90000)).json()
    expect(lagi.baru).toBe(false)
    expect(lagi.kartu.id).toBe(a.id)
    expect(lagi.kartu.waktu_ms).toBe(a.waktu_ms)
    expect((await ustadz(`/api/kartu/${a.id}`, { method: 'DELETE' })).status).toBe(200)
    const detail = await (await ustadz(`/api/koreksi/${kor}`)).json()
    expect(detail.kartu).toEqual([])
    expect((await (await ketuk(kor, kata[0])).json()).baru).toBe(true)
  })
  it('kata tanpa harakat: kartu tetap terbentuk dengan tanda "belum ada bentuk benar"', async () => {
    const { kor, kata } = await siapkan()
    const { kartu } = await (await ketuk(kor, kata[1])).json()
    expect(kartu).toMatchObject({ bentuk: [null], bentuk_status: 'belum' })
  })
  it('beberapa kata digabung menjadi satu kartu (satu nomor saja)', async () => {
    const { kor, kata } = await siapkan()
    const a = (await (await ketuk(kor, kata[0])).json()).kartu
    const gabung = await kirimJson(ustadz, `/api/kartu/${a.id}/kata`, 'POST', { kata_id: kata[2] })
    const g = await gabung.json()
    expect(g.kata_ids).toEqual([kata[0], kata[2]])
    expect(g.bentuk).toEqual(['اَبَ', 'بَثَ'])
    expect(g.konteks.idx).toEqual([0, 2])
    expect((await kirimJson(ustadz, `/api/kartu/${a.id}/kata`, 'POST', { kata_id: kata[3] })).status).toBe(422) // nomor lain
    const kataLain = (await (await ketuk(kor, kata[4])).json()).kartu
    expect((await kirimJson(ustadz, `/api/kartu/${kataLain.id}/kata`, 'POST', { kata_id: kata[0] })).status).toBe(409) // sudah di kartu lain
    const lepas = await ustadz(`/api/kartu/${a.id}/kata/${kata[2]}`, { method: 'DELETE' })
    expect((await lepas.json()).kata_ids).toEqual([kata[0]])
  })
  it('kategori, teks, yang dibaca, dan suara penjelasan; hanya ustadz', async () => {
    const { kor, kata } = await siapkan()
    const a = (await (await ketuk(kor, kata[0])).json()).kartu
    expect((await kirimJson(dito, `/api/kartu/${a.id}`, 'PATCH', { kategori: 'irab' })).status).toBe(403)
    expect((await kirimJson(ustadz, `/api/kartu/${a.id}`, 'PATCH', { kategori: 'ngawur' })).status).toBe(400)
    const ok = await (await kirimJson(ustadz, `/api/kartu/${a.id}`, 'PATCH', { kategori: 'irab', teks: 'mubtada mu\'akhkhar', dibaca: 'xyz' })).json()
    expect(ok).toMatchObject({ kategori: 'irab', teks: "mubtada mu'akhkhar", dibaca: 'xyz' })
    expect((await kirimJson(ustadz, `/api/kartu/${a.id}`, 'PATCH', { suara_id: 'tidak-ada-id' })).status).toBe(422)
    expect((await (await kirimJson(ustadz, `/api/kartu/${a.id}`, 'PATCH', { kategori: null })).json()).kategori).toBeNull()
  })
})

describe('Kirim koreksi dan privasi', () => {
  it('peserta baru melihat setelah dikirim; pihak lain dan admin tidak pernah; suara ustadz ikut terkunci', async () => {
    const { kor, kata, setoran, rek } = await siapkan()
    const a = (await (await ketuk(kor, kata[0])).json()).kartu
    // suara penjelasan ustadz
    const suara = idBaru()
    await unggahRekaman({ id: suara, cara: 'B', jenis: 'penjelasan', bagian: [{ format: 'audio/mpeg', bytes: acak(500, 4), durasiMs: 3000 }], kirim: ustadz, jeda: () => 0 })
    await kirimJson(ustadz, `/api/kartu/${a.id}`, 'PATCH', { suara_id: suara })
    // draf: peserta tidak melihat apa pun
    expect((await dito(`/api/koreksi/${kor}`)).status).toBe(404)
    expect((await (await dito('/api/saya/koreksi')).json())).toEqual([])
    expect((await dito(`/api/rekaman/${suara}/bagian/0/audio`)).status).toBe(403)
    expect((await (await dito('/api/buku-koreksi')).json()).kartu).toEqual([])
    expect((await (await dito('/api/beranda')).json()).tindakan.some((t) => t.jenis === 'koreksi')).toBe(false)
    // kirim
    expect((await dito(`/api/koreksi/${kor}/kirim`, { method: 'POST' })).status).toBe(403)
    expect((await ustadz(`/api/koreksi/${kor}/kirim`, { method: 'POST' })).status).toBe(200)
    expect((await env.UTAMA.prepare('SELECT status FROM setoran WHERE id = ?').bind(setoran).first()).status).toBe('sudah-dikoreksi')
    const lihat = await dito(`/api/koreksi/${kor}`)
    expect(lihat.status).toBe(200)
    const d = await lihat.json()
    expect(d.kartu[0]).toMatchObject({ bentuk: ['اَبَ'], suara_id: suara, bacaan_ada: true })
    // peserta hanya menerima id + gundul untuk teks halaman
    for (const k of d.butir.flatMap((b) => b.bagian.flatMap((g) => g.kata))) expect(Object.keys(k).sort()).toEqual(['gundul', 'id'])
    expect((await dito(`/api/rekaman/${suara}/bagian/0/audio`)).status).toBe(200)
    expect((await dito(`/api/rekaman/${rek}/bagian/0/audio`)).status).toBe(200)
    expect((await (await dito('/api/beranda')).json()).tindakan[0].jenis).toBe('koreksi')
    // pihak lain
    for (const siapa of [lain, admin]) {
      expect((await siapa(`/api/koreksi/${kor}`)).status).toBe(404)
      expect((await siapa(`/api/rekaman/${suara}/bagian/0/audio`)).status).toBe(403)
      expect((await siapa(`/api/rekaman/${rek}/bagian/0/audio`)).status).toBe(403)
      expect((await (await siapa('/api/buku-koreksi')).json()).kartu).toEqual([])
    }
    // dibuka sekali, status berubah
    expect((await lain(`/api/koreksi/${kor}/dibuka`, { method: 'POST' })).status).toBe(404)
    expect((await dito(`/api/koreksi/${kor}/dibuka`, { method: 'POST' })).status).toBe(200)
    const buka1 = (await env.UTAMA.prepare('SELECT dibuka FROM koreksi WHERE id = ?').bind(kor).first()).dibuka
    await dito(`/api/koreksi/${kor}/dibuka`, { method: 'POST' })
    expect((await env.UTAMA.prepare('SELECT dibuka FROM koreksi WHERE id = ?').bind(kor).first()).dibuka).toBe(buka1)
    expect((await env.UTAMA.prepare('SELECT status FROM setoran WHERE id = ?').bind(setoran).first()).status).toBe('sudah-dibuka')
    expect((await (await dito('/api/beranda')).json()).tindakan.some((t) => t.jenis === 'koreksi')).toBe(false)
  })
  it('setelah terkirim ustadz masih bisa mengubah dan menambah kartu', async () => {
    const { kor, kata } = await siapkan()
    await ustadz(`/api/koreksi/${kor}/kirim`, { method: 'POST' })
    expect((await ketuk(kor, kata[0])).status).toBe(201)
    expect((await (await dito(`/api/koreksi/${kor}`)).json()).kartu.length).toBe(1)
  })
  it('tanpa kartu pun boleh dikirim; catatan umum tersimpan', async () => {
    const { kor } = await siapkan()
    expect((await kirimJson(ustadz, `/api/koreksi/${kor}`, 'PUT', { catatan_teks: 'Bacaan sudah baik.' })).status).toBe(200)
    expect((await ustadz(`/api/koreksi/${kor}/kirim`, { method: 'POST' })).status).toBe(200)
    const d = await (await dito(`/api/koreksi/${kor}`)).json()
    expect(d.kartu).toEqual([])
    expect(d.catatan_teks).toBe('Bacaan sudah baik.')
  })
  it('Buku Koreksi: saring menurut kategori dan halaman', async () => {
    const { kor, kata, halaman } = await siapkan()
    const a = (await (await ketuk(kor, kata[0])).json()).kartu
    const b = (await (await ketuk(kor, kata[2])).json()).kartu
    await kirimJson(ustadz, `/api/kartu/${a.id}`, 'PATCH', { kategori: 'irab' })
    await kirimJson(ustadz, `/api/kartu/${b.id}`, 'PATCH', { kategori: 'huruf' })
    await ustadz(`/api/koreksi/${kor}/kirim`, { method: 'POST' })
    expect((await (await dito(`/api/buku-koreksi?halaman=${halaman}`)).json()).kartu.length).toBe(2)
    const irab = (await (await dito(`/api/buku-koreksi?kategori=irab&halaman=${halaman}`)).json()).kartu
    expect(irab.map((x) => x.id)).toEqual([a.id])
  })
})

describe('Jalur cadangan: bentuk benar disusun peserta, disetujui ustadz', () => {
  it('peserta mengusulkan, ustadz menyetujui; kartu baru masuk latihan; lapis halaman terisi untuk berikutnya', async () => {
    const { kor, kata } = await siapkan()
    const a = (await (await ketuk(kor, kata[1])).json()).kartu
    await ustadz(`/api/koreksi/${kor}/kirim`, { method: 'POST' })
    const usul = (bentuk, siapa = dito) => kirimJson(siapa, `/api/kartu/${a.id}/usulan`, 'PUT', { bentuk })
    expect((await usul(['اَتَ'], lain)).status).toBe(404)
    expect((await usul(['ات'])).status).toBe(422) // tanpa harakat
    expect((await usul(['بَثَ'])).status).toBe(422) // huruf beda
    expect((await usul(['اَتَ'])).status).toBe(200)
    const menunggu = await (await ustadz('/api/ustadz/menunggu-bentuk')).json()
    expect(menunggu.find((x) => x.id === a.id)).toMatchObject({ peserta: 'Dito', gundul: ['ات'], usulan: ['اَتَ'] })
    expect((await dito('/api/ustadz/menunggu-bentuk')).status).toBe(403)
    expect((await kirimJson(dito, `/api/kartu/${a.id}/setujui`, 'POST', {})).status).toBe(403)
    // ustadz membetulkan
    const ok = await (await kirimJson(ustadz, `/api/kartu/${a.id}/setujui`, 'POST', { bentuk: ['اَتِ'] })).json()
    expect(ok).toMatchObject({ bentuk: ['اَتِ'], bentuk_status: 'lengkap' })
    const k = await env.UTAMA.prepare('SELECT berharakat, asal, disetujui FROM kata WHERE id = ?').bind(kata[1]).first()
    expect(k).toEqual({ berharakat: 'اَتِ', asal: 'peserta', disetujui: 1 })
    expect((await (await ustadz('/api/ustadz/menunggu-bentuk')).json()).length).toBe(0)
    // usulan baru ditolak karena sudah lengkap
    expect((await usul(['اَتَ'])).status).toBe(409)
  })
})
