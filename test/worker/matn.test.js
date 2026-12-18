import { describe, expect, it } from 'vitest'
import tanzil from 'ar.tanzil.quran-simple.txt/content.json'
import jumlah from '../../data/quran/jumlah-ayat.json'
import { buatMushaf } from '../../src/lib/matn/mushaf.js'
import { kirimJson, sebagai } from './bantu.js'

const mushaf = buatMushaf(tanzil, jumlah.jumlahAyat)
const dito = sebagai('dito'), ustadz = sebagai('ustadz'), lain = sebagai('lain'), admin = sebagai('admin')
const angka = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d])
const beriHarakat = (g) => g.replace(/([\u0621-\u064A])/g, '$1\u064E') // bentuk uji, bukan teks Arab sungguhan

/** HTML ala turath.io, disusun dari teks Tanzil supaya tidak ada teks Arab buatan tangan. */
function htmlUji({ cetak = 62, kutipan = mushaf.ayat(6, 1), rujukan = '[الأنعام: ١]', kalimat = mushaf.ayat(1, 1) } = {}) {
  return `<article class="paper"><div class="page-no">${angka(cetak)}</div><span data-type=title>[${mushaf.ayat(1, 2).split(' ').slice(0, 2).join(' ')}]</span><br>`
    + `${angka(1)}- ${kalimat.split(' ').slice(0, 2).join(' ')} ﴿${kutipan}﴾ <span class=ayah-tag>${rujukan}</span><br>`
    + `${angka(2)}- ${mushaf.ayat(2, 255).split(' ').slice(0, 4).join(' ')}.<br></article>`
}
const buatKitab = async () => (await (await kirimJson(admin, '/api/matn/kitab', 'POST', { judul: 'Kitab Uji', muhaqqiq: 'Penguji' })).json()).id
const impor = async (kitab, opsi = {}, siapa = dito) => kirimJson(siapa, '/api/matn/halaman', 'POST', { kitab_id: kitab, halaman_web: [9], html: [htmlUji(opsi)], ...opsi.badan })

describe('Pengisian halaman matn', () => {
  it('hanya admin yang membuat kitab dan mengimpor halaman', async () => {
    expect((await kirimJson(lain, '/api/matn/kitab', 'POST', { judul: 'X' })).status).toBe(403)
    expect((await kirimJson(ustadz, '/api/matn/kitab', 'POST', { judul: 'X' })).status).toBe(403)
    const k = await buatKitab()
    expect((await impor(k, {}, lain)).status).toBe(403)
    expect((await impor(k, {}, ustadz)).status).toBe(403)
  })

  it('kata ayat terisi otomatis dari mushaf; kata bukan ayat dibiarkan kosong', async () => {
    const k = await buatKitab()
    const r = await impor(k)
    expect(r.status).toBe(201)
    const { id, ringkas } = await r.json()
    const h = await (await dito(`/api/matn/halaman/${id}`)).json()
    const kata = h.butir.flatMap((b) => b.bagian.flatMap((g) => g.kata.map((x) => ({ ...x, letak: b.letak, jenis: g.jenis }))))
    const ayat = kata.filter((x) => x.jenis === 'kutipan')
    expect(ayat.length).toBe(mushaf.kata(6, 1).length)
    expect(ayat.every((x) => x.status === 'cocok' && x.asal === 'mushaf' && x.disetujui && x.berharakat)).toBe(true)
    expect(ayat.map((x) => x.berharakat)).toEqual(mushaf.kata(6, 1).map((x) => x.teks))
    const bukan = kata.filter((x) => x.jenis !== 'kutipan')
    expect(bukan.length).toBeGreaterThan(0)
    expect(bukan.every((x) => x.berharakat === null && x.asal === null && x.status === 'kosong-bukan-ayat')).toBe(true)
    expect(ringkas.terisi).toBe(ayat.length)
  })

  it('kata yang gagal dicocokkan terlihat dan tidak terisi tebakan (rujukan salah)', async () => {
    const k = await buatKitab()
    const { id } = await (await impor(k, { rujukan: '[الأنعام: ٢]', badan: { cetak_awal: 7, cetak_akhir: 7 } })).json()
    const h = await (await dito(`/api/matn/halaman/${id}`)).json()
    const ayat = h.butir.flatMap((b) => b.bagian).filter((g) => g.jenis === 'kutipan').flatMap((g) => g.kata)
    expect(ayat.every((x) => (x.status === 'cocok') === (x.berharakat !== null))).toBe(true) // terisi hanya bila cocok persis
    expect(ayat.some((x) => x.status === 'tidak-cocok' && x.berharakat === null)).toBe(true)
    expect(h.ringkas.tidakCocok).toBeGreaterThan(0)
  })

  it('rujukan dibetulkan manusia, pencocokan diulang dari mushaf', async () => {
    const k = await buatKitab()
    const { id } = await (await impor(k, { rujukan: '[الأنعام: ٢]', badan: { cetak_awal: 8, cetak_akhir: 8 } })).json()
    const salah = (await kirimJson(admin, `/api/matn/halaman/${id}/rujukan`, 'PUT', { butir: 1, bagian: 1, rujukan: 'bukan rujukan' })).status
    expect(salah).toBe(400)
    expect((await kirimJson(lain, `/api/matn/halaman/${id}/rujukan`, 'PUT', { butir: 1, bagian: 1, rujukan: '6:1' })).status).toBe(404) // peserta: draf tidak tampak
    const ok = await kirimJson(admin, `/api/matn/halaman/${id}/rujukan`, 'PUT', { butir: 1, bagian: 1, rujukan: '6:1' })
    expect(ok.status).toBe(200)
    const h = await (await admin(`/api/matn/halaman/${id}`)).json()
    const ayat = h.butir.flatMap((b) => b.bagian).filter((g) => g.jenis === 'kutipan').flatMap((g) => g.kata)
    expect(ayat.every((x) => x.status === 'cocok')).toBe(true)
  })
})

describe('Isian manual dan persetujuan ustadz', () => {
  it('admin mengisi harakat; baru dipakai setelah ustadz menyetujui; huruf harus sama', async () => {
    const k = await buatKitab()
    const { id } = await (await impor(k, { badan: { cetak_awal: 9, cetak_akhir: 9 } })).json()
    const h = await (await admin(`/api/matn/halaman/${id}`)).json()
    const kata = h.butir.flatMap((b) => b.bagian).find((g) => g.jenis === 'kalimat').kata[0]
    expect((await kirimJson(lain, `/api/matn/kata/${kata.id}`, 'PUT', { berharakat: beriHarakat(kata.gundul) })).status).toBe(403)
    expect((await kirimJson(admin, `/api/matn/kata/${kata.id}`, 'PUT', { berharakat: 'ابتث' + '\u064E' })).status).toBe(422) // huruf beda
    expect((await kirimJson(admin, `/api/matn/kata/${kata.id}`, 'PUT', { berharakat: kata.gundul })).status).toBe(422) // tanpa harakat
    expect((await kirimJson(admin, `/api/matn/kata/${kata.id}`, 'PUT', { berharakat: beriHarakat(kata.gundul) })).status).toBe(200)
    const menunggu = await (await ustadz('/api/matn/menunggu')).json()
    expect(menunggu.some((x) => x.id === kata.id)).toBe(true)
    expect((await admin('/api/matn/menunggu')).status).toBe(403)
    expect((await admin(`/api/matn/kata/${kata.id}/setujui`, { method: 'POST' })).status).toBe(403)
    expect((await ustadz(`/api/matn/kata/${kata.id}/setujui`, { method: 'POST' })).status).toBe(200)
    expect((await (await ustadz('/api/matn/menunggu')).json()).some((x) => x.id === kata.id)).toBe(false)
    // kata dari mushaf tidak bisa ditimpa
    const ayat = h.butir.flatMap((b) => b.bagian).find((g) => g.jenis === 'kutipan').kata[0]
    expect((await kirimJson(admin, `/api/matn/kata/${ayat.id}`, 'PUT', { berharakat: beriHarakat(ayat.gundul) })).status).toBe(409)
  })
})

describe('Siapa melihat apa', () => {
  it('peserta hanya melihat gundul dari halaman yang siap; lapis berharakat tidak pernah keluar', async () => {
    const k = await buatKitab()
    const { id } = await (await impor(k, { badan: { cetak_awal: 10, cetak_akhir: 10 } })).json()
    expect((await lain(`/api/matn/halaman/${id}`)).status).toBe(404)
    expect((await (await lain('/api/matn/kitab')).json()).find((x) => x.id === k).halaman).toEqual([])
    expect((await admin(`/api/matn/halaman/${id}`)).status).toBe(200)
    expect((await ustadz(`/api/matn/halaman/${id}`)).status).toBe(200)
    expect((await lain(`/api/matn/halaman/${id}/siap`, { method: 'POST' })).status).toBe(404) // draf tidak tampak bagi peserta
    expect((await ustadz(`/api/matn/halaman/${id}/siap`, { method: 'POST' })).status).toBe(403)
    expect((await admin(`/api/matn/halaman/${id}/siap`, { method: 'POST' })).status).toBe(200)
    const res = await lain(`/api/matn/halaman/${id}`)
    const teks = await res.text()
    const h = JSON.parse(teks)
    for (const g of h.butir.flatMap((b) => b.bagian)) for (const x of g.kata) expect(Object.keys(x).sort()).toEqual(['gundul', 'id'])
    // tidak ada harakat sama sekali di jawaban untuk peserta
    expect(/[\u064B-\u0652]/.test(teks)).toBe(false)
    expect(teks).not.toMatch(/berharakat|rujukan|usulan/)
    // admin/ustadz melihat dua lapis
    expect(/[\u064B-\u0652]/.test(await (await ustadz(`/api/matn/halaman/${id}`)).text())).toBe(true)
    // halaman siap tidak diimpor ulang diam-diam
    expect((await impor(k, { badan: { cetak_awal: 10, cetak_akhir: 10 } }, admin)).status).toBe(409)
  })
})
