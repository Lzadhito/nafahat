// Teman (/api/teman). Aturan privasinya dipegang di sini, bukan di layar:
// - hari belajar hanya pekan ini, hanya untuk sesama anggota lingkaran atau yang saling mengikuti, dan tidak sama sekali
//   dari orang yang menyembunyikan harinya; apa dan berapa yang dipelajari tidak pernah dikirim;
// - yang belum dikenal hanya terlihat bila memilih tampil di Cari teman, hanya oleh sesama ikhwan atau sesama akhwat,
//   dan hanya nama depannya.
import { BARIS_SURAT, giliran, ISI_LINGKAR, MAKS_IKUTI, MAKS_LAPOR, namaDepan, namaLingkar, PANJANG_SURAT } from '../src/lib/teman.js'
import { senin as seninDari, tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { hariSejak } from './belajar.js'
import { bacaJson, galat, idAcak, json, kodeAcak, sekarang } from './util.js'

const KODE = /^[A-Z0-9]{12}$/
const HASIL_CARI = 30

const q = (env, sql, ...isi) => env.UTAMA.prepare(sql).bind(...isi)
const semua = async (s) => (await s.all()).results
const profil = async (env, id) => (await q(env, 'SELECT * FROM teman_profil WHERE orang_id = ?', id).first()) ?? { sembunyi: 0, jelajah: 0, jk: null, minta: null }
const ubahProfil = (env, id, kolom, nilai) => q(env, `INSERT INTO teman_profil (orang_id, ${kolom}) VALUES (?, ?) ON CONFLICT (orang_id) DO UPDATE SET ${kolom} = excluded.${kolom}`, id, nilai)
const keanggotaan = (env, id) => q(env, 'SELECT a.lingkar_id, l.kode, l.pembuat FROM lingkar_anggota a JOIN lingkar l ON l.id = a.lingkar_id WHERE a.orang_id = ?', id).first()
/** Anggota aktif satu lingkaran, menurut urutan bergabung. */
const anggotaDari = (env, id) => semua(q(env, 'SELECT o.id, o.nama FROM lingkar_anggota a JOIN orang o ON o.id = a.orang_id WHERE a.lingkar_id = ? AND o.aktif = 1 ORDER BY a.gabung, a.orang_id', id))
/** Dilaporkan cukup banyak orang berbeda: tidak lagi tampil, mencari, atau mengikuti orang baru. */
const dilaporkan = async (env, id) => (await q(env, 'SELECT count(*) AS n FROM teman_lapor WHERE dilapor = ?', id).first()).n >= MAKS_LAPOR
/** Orang yang diblokir oleh atau memblokir `id`. */
const terblokir = async (env, id) => new Set((await semua(q(env, 'SELECT diblokir AS x FROM teman_blokir WHERE orang_id = ?1 UNION SELECT orang_id FROM teman_blokir WHERE diblokir = ?1', id))).map((r) => r.x))

/** Siapa saja yang berhubungan dengan pemakai: lingkaran, saling mengikuti, dan yang baru satu arah. */
export async function hubungan(env, orang) {
  const [lingkar, blokir, ikut, pengikut] = await Promise.all([
    keanggotaan(env, orang.id),
    terblokir(env, orang.id),
    semua(q(env, 'SELECT o.id, o.nama FROM teman_ikuti i JOIN orang o ON o.id = i.diikuti AND o.aktif = 1 WHERE i.orang_id = ?', orang.id)),
    semua(q(env, 'SELECT o.id, o.nama FROM teman_ikuti i JOIN orang o ON o.id = i.orang_id AND o.aktif = 1 WHERE i.diikuti = ?', orang.id)),
  ])
  const anggota = lingkar ? await anggotaDari(env, lingkar.lingkar_id) : []
  const nama = namaLingkar(anggota.map((x) => x.nama))
  const teman = new Map(anggota.map((x, i) => [x.id, { id: x.id, nama: nama[i], diLingkar: true }]))
  const diikuti = new Set(ikut.map((x) => x.id)), mengikuti = new Set(pengikut.map((x) => x.id))
  for (const x of ikut) {
    if (mengikuti.has(x.id) && !teman.has(x.id)) teman.set(x.id, { id: x.id, nama: namaDepan(x.nama), diLingkar: false })
  }
  for (const x of teman.values()) x.diikuti = diikuti.has(x.id)
  for (const id of blokir) teman.delete(id)
  teman.delete(orang.id)
  const satuArah = (daftar, balik) => daftar.filter((x) => !balik.has(x.id) && !blokir.has(x.id) && !teman.has(x.id)).map((x) => ({ id: x.id, nama: namaDepan(x.nama) }))
  return { lingkar, anggota, teman, blokir, pengikut: satuArah(pengikut, diikuti), menunggu: satuArah(ikut, mengikuti) }
}

async function ringkasan(env, orang) {
  const [h, saya] = await Promise.all([hubungan(env, orang), profil(env, orang.id)])
  const senin = seninDari(tanggalLokal(Date.now(), orang.zona)), minggu = tambahHari(senin, 6)
  const diri = { id: orang.id, nama: h.anggota.length ? namaLingkar(h.anggota.map((x) => x.nama))[h.anggota.findIndex((x) => x.id === orang.id)] : namaDepan(orang.nama), saya: true, diLingkar: !!h.lingkar }
  const daftar = [diri, ...h.teman.values()]
  const info = new Map((await semua(q(env, 'SELECT o.id, o.zona, p.sembunyi, p.minta FROM orang o LEFT JOIN teman_profil p ON p.orang_id = o.id WHERE o.id IN (SELECT value FROM json_each(?))', JSON.stringify(daftar.map((x) => x.id))))).map((r) => [r.id, r]))
  // Yang menyembunyikan harinya tidak ikut diambil sama sekali, kecuali pemakai sendiri. Sehari lebih awal untuk waktu UTC.
  const hari = await hariSejak(env, daftar.filter((x) => x.saya || !info.get(x.id).sembunyi).map((x) => info.get(x.id)), tambahHari(senin, -1))
  const teman = daftar.map((x) => {
    const i = info.get(x.id)
    return {
      ...x,
      sembunyi: !!i.sembunyi,
      // Pekan yang dilihat adalah pekan pemakai; tanggal tiap orang menurut zonanya sendiri.
      ...(hari.has(x.id) && { hari: hari.get(x.id).filter((d) => d >= senin && d <= minggu) }),
      minta: i.minta === seninDari(tanggalLokal(Date.now(), i.zona)),
    }
  })
  const surat = (await semua(q(env, 'SELECT id, dari, baris, teks FROM teman_surat WHERE untuk = ? ORDER BY dikirim', orang.id))).filter((s) => h.teman.has(s.dari))
  const idLingkar = h.anggota.map((x) => x.id)
  const lain = [...h.teman.keys()].sort()
  const diblokir = await semua(q(env, 'SELECT o.id, o.nama FROM teman_blokir b JOIN orang o ON o.id = b.diblokir WHERE b.orang_id = ?', orang.id))
  return {
    profil: { sembunyi: !!saya.sembunyi, jelajah: !!saya.jelajah, jk: saya.jk },
    lingkar: h.lingkar && { kode: h.lingkar.kode, pembuat: h.lingkar.pembuat === orang.id, jumlah: h.anggota.length },
    senin,
    teman: teman.toSorted((a, b) => a.nama.localeCompare(b.nama, 'id')),
    pengikut: h.pengikut,
    menunggu: h.menunggu,
    diblokir: diblokir.map((x) => ({ id: x.id, nama: namaDepan(x.nama) })),
    giliran: (idLingkar.length > 1 ? giliran(idLingkar, orang.id, senin) : giliran([orang.id, ...lain], orang.id, senin)) ?? null,
    surat: surat.map((s) => ({ ...s, nama: h.teman.get(s.dari).nama })),
  }
}

/** Daftar Cari teman: yang memilih tampil, sejenis, belum diikuti lebih dulu, teman dari teman di atas. Hanya nama depan. */
async function cari(env, orang, kata) {
  const saya = await profil(env, orang.id)
  if (!saya.jelajah) return null
  if (await dilaporkan(env, orang.id)) return []
  const h = await hubungan(env, orang)
  const calon = await semua(q(env, `SELECT o.id, o.nama,
      EXISTS (SELECT 1 FROM teman_ikuti i WHERE i.orang_id = ?1 AND i.diikuti = o.id) AS diikuti,
      EXISTS (SELECT 1 FROM teman_ikuti i WHERE i.orang_id = o.id AND i.diikuti = ?1) AS mengikuti
    FROM teman_profil p JOIN orang o ON o.id = p.orang_id AND o.aktif = 1
    WHERE p.jelajah = 1 AND p.jk = ?2 AND o.id != ?1
      AND (SELECT count(*) FROM teman_lapor l WHERE l.dilapor = o.id) < ?3
    ORDER BY o.dibuat DESC LIMIT 500`, orang.id, saya.jk, MAKS_LAPOR))
  // Teman dari teman: diikuti oleh orang yang sudah saling mengikuti atau selingkaran.
  const lewat = new Map()
  if (h.teman.size) {
    const baris = await semua(q(env, 'SELECT orang_id, diikuti FROM teman_ikuti WHERE orang_id IN (SELECT value FROM json_each(?))', JSON.stringify([...h.teman.keys()])))
    for (const r of baris) if (!lewat.has(r.diikuti)) lewat.set(r.diikuti, h.teman.get(r.orang_id).nama)
  }
  const dicari = kata.trim().toLowerCase().slice(0, 40)
  return calon
    .filter((x) => !h.blokir.has(x.id) && namaDepan(x.nama).toLowerCase().startsWith(dicari))
    .map((x) => ({ id: x.id, nama: namaDepan(x.nama), lewat: lewat.get(x.id) ?? null, diikuti: !!x.diikuti, mengikuti: !!x.mengikuti }))
    .toSorted((a, b) => Number(a.diikuti) - Number(b.diikuti) || Number(!a.lewat) - Number(!b.lewat))
    .slice(0, HASIL_CARI)
}

/** Masukkan orang ke lingkaran bila masih ada tempat; satu pernyataan, jadi dua ketukan bersamaan tidak melewati batas. */
const masuk = (env, orang, id) => q(env, 'INSERT OR IGNORE INTO lingkar_anggota (orang_id, lingkar_id, gabung) SELECT ?, ?, ? WHERE (SELECT count(*) FROM lingkar_anggota WHERE lingkar_id = ?) < ?', orang.id, id, sekarang(), id, ISI_LINGKAR)

/** Keluarkan seseorang dari lingkaran. Lingkaran kosong dihapus; pembuat yang pergi diganti anggota terlama. */
const lepas = (env, id, orangId) => env.UTAMA.batch([
  q(env, 'DELETE FROM lingkar_anggota WHERE lingkar_id = ? AND orang_id = ?', id, orangId),
  q(env, 'DELETE FROM lingkar WHERE id = ? AND NOT EXISTS (SELECT 1 FROM lingkar_anggota WHERE lingkar_id = ?)', id, id),
  q(env, 'UPDATE lingkar SET pembuat = (SELECT orang_id FROM lingkar_anggota WHERE lingkar_id = ? ORDER BY gabung, orang_id LIMIT 1) WHERE id = ? AND pembuat = ?', id, id, orangId),
])

/** Surat antara dua orang yang tidak lagi berteman dibuang, supaya tidak muncul lagi bila kelak berteman lagi. */
async function buangSurat(env, orang) {
  const ids = JSON.stringify([...(await hubungan(env, orang)).teman.keys()])
  await env.UTAMA.batch([
    q(env, 'DELETE FROM teman_surat WHERE untuk = ? AND dari NOT IN (SELECT value FROM json_each(?))', orang.id, ids),
    q(env, 'DELETE FROM teman_surat WHERE dari = ? AND untuk NOT IN (SELECT value FROM json_each(?))', orang.id, ids),
  ])
}

export async function ruteTeman(request, env, p, orang) {
  if (p[0] !== 'teman') return null
  const m = request.method, [, satu, dua, tiga] = p, n = p.length
  const beres = async () => json(await ringkasan(env, orang))

  if (n === 1 && m === 'GET') return beres()
  // Untuk tanda di tombol kepala layar: cukup jumlah surat yang belum dibuka.
  if (satu === 'tanda' && n === 2 && m === 'GET') {
    const { teman } = await hubungan(env, orang)
    const surat = await semua(q(env, 'SELECT dari FROM teman_surat WHERE untuk = ?', orang.id))
    return json({ surat: surat.filter((s) => teman.has(s.dari)).length })
  }

  // ---- Lingkaran ----
  if (satu === 'lingkar' && n === 2 && m === 'POST') {
    if (await keanggotaan(env, orang.id)) return galat(409, 'Kamu sudah ada di sebuah lingkaran.')
    const b = await bacaJson(request), id = idAcak('l')
    if (b?.sembunyi === true) await ubahProfil(env, orang.id, 'sembunyi', 1).run()
    await env.UTAMA.batch([q(env, 'INSERT INTO lingkar (id, kode, pembuat) VALUES (?, ?, ?)', id, kodeAcak(12), orang.id), masuk(env, orang, id)])
    return beres()
  }
  if (satu === 'lingkar' && n === 2 && m === 'DELETE') {
    const a = await keanggotaan(env, orang.id)
    if (a) { await lepas(env, a.lingkar_id, orang.id); await buangSurat(env, orang) }
    return beres()
  }
  if (satu === 'lingkar' && n === 3 && m === 'DELETE') {
    const a = await keanggotaan(env, orang.id)
    if (!a || a.pembuat !== orang.id || dua === orang.id) return galat(403, 'Hanya pembuat lingkaran yang bisa mengeluarkan anggota.')
    await lepas(env, a.lingkar_id, dua)
    // Tautan lama tidak boleh dipakai untuk masuk kembali.
    await q(env, 'UPDATE lingkar SET kode = ? WHERE id = ?', kodeAcak(12), a.lingkar_id).run()
    await buangSurat(env, orang)
    return beres()
  }
  // Kode undangan dikirim di badan permintaan, supaya tidak tercatat di log alamat.
  if ((satu === 'undangan' || satu === 'gabung') && n === 2 && m === 'POST') {
    const b = await bacaJson(request)
    const l = KODE.test(b?.kode ?? '') && await q(env, 'SELECT id FROM lingkar WHERE kode = ?', b.kode).first()
    if (!l) return galat(404, 'Undangan ini tidak berlaku lagi.')
    const anggota = await anggotaDari(env, l.id), punya = await keanggotaan(env, orang.id)
    if (satu === 'undangan') return json({ anggota: namaLingkar(anggota.map((x) => x.nama)), penuh: anggota.length >= ISI_LINGKAR, sudah: punya ? (punya.lingkar_id === l.id ? 'ini' : 'lain') : null })
    if (punya) return punya.lingkar_id === l.id ? beres() : galat(409, 'Kamu sudah ada di sebuah lingkaran.')
    const { meta } = await masuk(env, orang, l.id).run()
    if (!meta.changes) return galat(409, 'Lingkaran ini sudah penuh.')
    if (b.sembunyi === true) await ubahProfil(env, orang.id, 'sembunyi', 1).run()
    return beres()
  }

  if (satu === 'saya' && n === 2 && m === 'PUT') {
    const b = await bacaJson(request)
    if (typeof b?.sembunyi === 'boolean') await ubahProfil(env, orang.id, 'sembunyi', b.sembunyi ? 1 : 0).run()
    else if (typeof b?.minta === 'boolean') await ubahProfil(env, orang.id, 'minta', b.minta ? seninDari(tanggalLokal(Date.now(), orang.zona)) : null).run()
    else if (b?.jelajah === false) await ubahProfil(env, orang.id, 'jelajah', 0).run()
    else return galat(400, 'Isian tidak sah')
    return beres()
  }

  // ---- Cari teman ----
  if (satu === 'jelajah' && n === 2 && m === 'PUT') {
    const b = await bacaJson(request), lama = await profil(env, orang.id)
    // Sekali dipilih, ikhwan atau akhwat tidak bisa diganti lewat aplikasi.
    if (b?.dewasa !== true || !['l', 'p'].includes(b?.jk) || (lama.jk && lama.jk !== b.jk)) return galat(400, 'Isian tidak sah')
    await env.UTAMA.batch([ubahProfil(env, orang.id, 'jk', b.jk), ubahProfil(env, orang.id, 'jelajah', 1)])
    return beres()
  }
  if (satu === 'jelajah' && n === 2 && m === 'GET') {
    const hasil = await cari(env, orang, new URL(request.url).searchParams.get('q') ?? '')
    return hasil ? json({ orang: hasil }) : galat(403, 'Nyalakan Cari teman dulu.')
  }
  if (satu === 'ikuti' && n === 3 && m === 'PUT') {
    if (dua === orang.id) return galat(400, 'Isian tidak sah')
    const [saya, dia, blokir, balik] = await Promise.all([
      profil(env, orang.id), profil(env, dua), terblokir(env, orang.id),
      q(env, 'SELECT 1 FROM teman_ikuti WHERE orang_id = ? AND diikuti = ?', dua, orang.id).first(),
    ])
    // Mengikuti balik selalu boleh; selain itu keduanya harus memilih tampil dan sejenis.
    const baru = !balik && dia.jelajah && dia.jk === saya.jk && !(await dilaporkan(env, orang.id)) && !(await dilaporkan(env, dua))
    if (blokir.has(dua) || !saya.jelajah || !(balik || baru)) return galat(404, 'Orang ini tidak bisa diikuti.')
    const { meta } = await q(env, 'INSERT OR IGNORE INTO teman_ikuti (orang_id, diikuti) SELECT ?1, ?2 WHERE (SELECT count(*) FROM teman_ikuti WHERE orang_id = ?1) < ?3', orang.id, dua, MAKS_IKUTI).run()
    if (!meta.changes && !(await q(env, 'SELECT 1 FROM teman_ikuti WHERE orang_id = ? AND diikuti = ?', orang.id, dua).first())) return galat(409, 'Kamu sudah mengikuti terlalu banyak orang.')
    return beres()
  }
  if (satu === 'ikuti' && n === 3 && m === 'DELETE') {
    await q(env, 'DELETE FROM teman_ikuti WHERE orang_id = ? AND diikuti = ?', orang.id, dua).run()
    await buangSurat(env, orang)
    return beres()
  }
  if (satu === 'blokir' && n === 3 && m === 'PUT') {
    if (dua === orang.id || !(await q(env, 'SELECT 1 FROM orang WHERE id = ?', dua).first())) return galat(400, 'Isian tidak sah')
    const b = await bacaJson(request)
    await env.UTAMA.batch([
      q(env, 'INSERT OR IGNORE INTO teman_blokir (orang_id, diblokir) VALUES (?, ?)', orang.id, dua),
      q(env, 'DELETE FROM teman_ikuti WHERE (orang_id = ?1 AND diikuti = ?2) OR (orang_id = ?2 AND diikuti = ?1)', orang.id, dua),
      q(env, 'DELETE FROM teman_surat WHERE (dari = ?1 AND untuk = ?2) OR (dari = ?2 AND untuk = ?1)', orang.id, dua),
      ...(b?.lapor === true ? [q(env, 'INSERT OR IGNORE INTO teman_lapor (pelapor, dilapor, waktu) VALUES (?, ?, ?)', orang.id, dua, sekarang())] : []),
    ])
    return beres()
  }
  if (satu === 'blokir' && n === 3 && m === 'DELETE') {
    await q(env, 'DELETE FROM teman_blokir WHERE orang_id = ? AND diblokir = ?', orang.id, dua).run()
    return beres()
  }

  // ---- Surat ----
  if (satu === 'surat' && n === 2 && m === 'POST') {
    const b = await bacaJson(request)
    // Salah satu saja: kunci kalimat siap pakai, atau tulisan sendiri.
    const sendiri = b?.teks !== undefined
    const teks = sendiri && typeof b.teks === 'string' ? b.teks.trim() : ''
    const sah = sendiri ? b.baris === undefined && teks !== '' && [...teks].length <= PANJANG_SURAT : Object.hasOwn(BARIS_SURAT, b?.baris ?? '')
    if (!sah || !(await hubungan(env, orang)).teman.has(b.untuk)) return galat(400, 'Isian tidak sah')
    await q(env, 'INSERT OR REPLACE INTO teman_surat (id, dari, untuk, baris, teks, dikirim) VALUES (?, ?, ?, ?, ?, ?)', idAcak('s'), orang.id, b.untuk, sendiri ? '' : b.baris, sendiri ? teks : null, sekarang()).run()
    return beres()
  }
  if (satu === 'surat' && tiga === 'buka' && n === 4 && m === 'POST') {
    await q(env, 'DELETE FROM teman_surat WHERE id = ? AND untuk = ?', dua, orang.id).run()
    return json({ ok: true })
  }
  return null
}
