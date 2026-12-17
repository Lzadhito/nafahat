import { SELF } from 'cloudflare:test'

export const BASIS = 'https://nafahat.test'
/** fetch dengan sesi contoh milik orang itu (null = tanpa sesi). */
export const sebagai = (id) => (path, init = {}) =>
  SELF.fetch(BASIS + path, { ...init, headers: { ...init.headers, ...(id ? { authorization: `Bearer sesi-${id}` } : {}) } })
export const dengan = (token) => (path, init = {}) =>
  SELF.fetch(BASIS + path, { ...init, headers: { ...init.headers, authorization: `Bearer ${token}` } })
export const kirimJson = (f, path, metode, isi) => f(path, { method: metode, body: JSON.stringify(isi), headers: { 'content-type': 'application/json' } })
export const acak = (n, benih = 1) => { const b = new Uint8Array(n); let x = benih; for (let i = 0; i < n; i++) { x = (x * 1103515245 + 12345) >>> 0; b[i] = x >>> 24 } return b }
let urut = 0
export const idBaru = () => `uji-${Date.now()}-${urut++}`

/** Halaman siap dengan kata contoh (huruf polos, bukan teks matn). Mengembalikan id halaman. */
export async function buatHalamanSiap(env, { kata = ['ا ب ت', 'ث ج ح', 'خ د ذ'] } = {}) {
  const k = idBaru(), h = idBaru()
  await env.UTAMA.prepare("INSERT INTO kitab (id, judul, muhaqqiq) VALUES (?, 'Kitab Uji', 'Penguji')").bind(k).run()
  await env.UTAMA.prepare("INSERT INTO halaman (id, kitab_id, cetak_awal, cetak_akhir, urutan, status) VALUES (?, ?, 62, 63, 1, 'siap')").bind(h, k).run()
  let urut = 0
  for (const [i, kal] of kata.entries()) {
    for (const g of kal.split(' ')) {
      await env.UTAMA.prepare("INSERT INTO kata (halaman_id, urut, butir, letak, jenis, bagian, gundul, status) VALUES (?, ?, ?, ?, 'kalimat', 0, ?, 'kosong-bukan-ayat')").bind(h, urut++, i, String(21 + i), g).run()
    }
  }
  return h
}

/** Halaman siap dengan dua nomor. Kata 'cocok' = punya bentuk berharakat yang disetujui; 'kosong' = belum ada. Bentuk uji, bukan teks matn. */
export async function buatHalamanKartu(env) {
  const k = idBaru(), h = idBaru()
  await env.UTAMA.prepare("INSERT INTO kitab (id, judul) VALUES (?, 'Kitab Uji')").bind(k).run()
  await env.UTAMA.prepare("INSERT INTO halaman (id, kitab_id, cetak_awal, cetak_akhir, urutan, status) VALUES (?, ?, 62, 62, 1, 'siap')").bind(h, k).run()
  const baris = [
    [0, '21', 'kutipan', 'اب', 'اَبَ', 'mushaf', 1, '6:59:3'], [0, '21', 'kutipan', 'ات', null, null, 0, null], [0, '21', 'kutipan', 'بث', 'بَثَ', 'mushaf', 1, '6:59:4'],
    [1, '22', 'kalimat', 'جح', null, null, 0, null], [1, '22', 'kalimat', 'خد', null, null, 0, null],
  ]
  const ids = []
  let urut = 0
  for (const [butir, letak, jenis, g, ber, asal, setuju, pos] of baris) {
    const r = await env.UTAMA.prepare("INSERT INTO kata (halaman_id, urut, butir, letak, jenis, bagian, gundul, berharakat, asal, status, disetujui, posisi_mushaf) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, 'cocok', ?, ?) RETURNING id")
      .bind(h, urut++, butir, letak, jenis, g, ber, asal, setuju, pos).first()
    ids.push(r.id)
  }
  return { halaman: h, kata: ids }
}

/** Membuat koreksi terkirim milik `orangId` berisi n kartu lengkap (langsung lewat SQL). Mengembalikan id kartu. */
export async function buatKartuLengkap(env, orangId, n, { pekan = '2031-01-02', status = 'lengkap' } = {}) {
  const h = await buatHalamanSiap(env)
  const t = idBaru(), rek = idBaru(), s = idBaru(), kor = idBaru()
  await env.UTAMA.prepare("INSERT INTO penugasan (id, pekan, orang_id, halaman_id, batas, ditetapkan_oleh) VALUES (?, ?, ?, ?, '2031-01-03T16:59:00Z', 'ustadz')").bind(t, `${pekan}-${t}`, orangId, h).run()
  await env.UTAMA.prepare("INSERT INTO rekaman (id, pemilik, cara, status, bagian) VALUES (?, ?, 'B', 'utuh', '[]')").bind(rek, orangId).run()
  await env.UTAMA.prepare('INSERT INTO setoran (id, penugasan_id, rekaman_id, status) VALUES (?, ?, ?, ?)').bind(s, t, rek, 'sudah-dikoreksi').run()
  await env.UTAMA.prepare("INSERT INTO koreksi (id, setoran_id, ustadz_id, status, dikirim) VALUES (?, ?, 'ustadz', 'terkirim', '2031-01-01T00:00:00Z')").bind(kor, s).run()
  const ids = []
  for (let i = 0; i < n; i++) {
    const id = `kartu-${kor}-${String(i).padStart(2, '0')}`
    await env.UTAMA.prepare("INSERT INTO kartu (id, koreksi_id, kata_ids, waktu_ms, bentuk, bentuk_status, konteks, dibuat) VALUES (?, ?, '[]', 0, ?, ?, ?, ?)")
      .bind(id, kor, JSON.stringify([`ب${'َ'}`]), status, JSON.stringify({ letak: '21', gundul: ['ا', 'ب', 'ت'], harakat: [null, null, null], idx: [1] }), `2031-01-01T00:00:${String(i).padStart(2, '0')}Z`).run()
    ids.push(id)
  }
  return ids
}
