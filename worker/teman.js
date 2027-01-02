// Teman (/api/teman). Aturan privasinya dipegang di sini, bukan di layar:
// - yang belum saling mengikuti hanya terlihat di daftar sesudah menjawab pemberitahuan dan tidak bersembunyi, dan
//   hanya nama depannya;
// - hari belajar hanya untuk yang saling mengikuti: satu tanggal terakhir dalam sepekan, dan tidak sama sekali dari
//   orang yang menyembunyikan harinya; apa dan berapa yang dipelajari tidak pernah dikirim.
import { BARIS_SURAT, MAKS_IKUTI, MAKS_LAPOR, namaDepan, PANJANG_SURAT } from '../src/lib/teman.js'
import { senin as seninDari, tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { hariSejak } from './belajar.js'
import { bacaJson, galat, idAcak, json, kodeAcak, sekarang } from './util.js'

const KODE = /^[A-Z0-9]{12}$/
const HASIL_CARI = 30

const q = (env, sql, ...isi) => env.UTAMA.prepare(sql).bind(...isi)
const semua = async (s) => (await s.all()).results
const profil = async (env, id) => (await q(env, 'SELECT * FROM teman_profil WHERE orang_id = ?', id).first()) ?? { sembunyi: 0, tahu: 0, tutup: 0, minta: null, kode: null }
const ubahProfil = (env, id, kolom, nilai) => q(env, `INSERT INTO teman_profil (orang_id, ${kolom}) VALUES (?, ?) ON CONFLICT (orang_id) DO UPDATE SET ${kolom} = excluded.${kolom}`, id, nilai)
/** Dilaporkan cukup banyak orang berbeda: tidak lagi tampil, mencari, atau mengikuti orang baru. */
const dilaporkan = async (env, id) => (await q(env, 'SELECT count(*) AS n FROM teman_lapor WHERE dilapor = ?', id).first()).n >= MAKS_LAPOR
/** Orang yang diblokir oleh atau memblokir `id`. */
const terblokir = async (env, id) => new Set((await semua(q(env, 'SELECT diblokir AS x FROM teman_blokir WHERE orang_id = ?1 UNION SELECT orang_id FROM teman_blokir WHERE diblokir = ?1', id))).map((r) => r.x))
/** Tampil di daftar: sudah menjawab pemberitahuan dan tidak bersembunyi. */
const tampil = (p) => !!p.tahu && !p.tutup

/** Siapa saja yang berhubungan dengan pemakai: saling mengikuti (teman), dan yang baru satu arah. */
export async function hubungan(env, orang) {
  const [blokir, ikut, pengikut] = await Promise.all([
    terblokir(env, orang.id),
    semua(q(env, 'SELECT o.id, o.nama FROM teman_ikuti i JOIN orang o ON o.id = i.diikuti AND o.aktif = 1 WHERE i.orang_id = ?', orang.id)),
    semua(q(env, 'SELECT o.id, o.nama FROM teman_ikuti i JOIN orang o ON o.id = i.orang_id AND o.aktif = 1 WHERE i.diikuti = ?', orang.id)),
  ])
  const diikuti = new Set(ikut.map((x) => x.id)), mengikuti = new Set(pengikut.map((x) => x.id))
  const polos = (x) => ({ id: x.id, nama: namaDepan(x.nama) })
  const teman = new Map(ikut.filter((x) => mengikuti.has(x.id) && !blokir.has(x.id)).map((x) => [x.id, polos(x)]))
  const satuArah = (daftar, balik) => daftar.filter((x) => !balik.has(x.id) && !blokir.has(x.id)).map(polos)
  return { teman, blokir, diikuti, mengikuti, pengikut: satuArah(pengikut, diikuti), menunggu: satuArah(ikut, mengikuti) }
}

/** Kode tautan undangan pemakai; dibuat saat pertama dibutuhkan. */
async function kodeSaya(env, id, saya) {
  if (saya.kode) return saya.kode
  await q(env, 'INSERT INTO teman_profil (orang_id, kode) VALUES (?, ?) ON CONFLICT (orang_id) DO UPDATE SET kode = coalesce(kode, excluded.kode)', id, kodeAcak(12)).run()
  return (await profil(env, id)).kode
}

async function ringkasan(env, orang) {
  const [h, saya] = await Promise.all([hubungan(env, orang), profil(env, orang.id)])
  const hariIni = tanggalLokal(Date.now(), orang.zona), awal = tambahHari(hariIni, -6)
  const ids = JSON.stringify([...h.teman.keys()])
  const info = new Map((await semua(q(env, 'SELECT o.id, o.zona, p.sembunyi, p.minta FROM orang o LEFT JOIN teman_profil p ON p.orang_id = o.id WHERE o.id IN (SELECT value FROM json_each(?))', ids))).map((r) => [r.id, r]))
  // Yang menyembunyikan harinya tidak ikut diambil sama sekali. Sehari lebih awal untuk waktu UTC.
  const hari = await hariSejak(env, [...info.values()].filter((x) => !x.sembunyi), tambahHari(awal, -1))
  const teman = [...h.teman.values()].map((x) => {
    const i = info.get(x.id)
    return {
      ...x,
      // Hanya tanggal terakhir sepekan ini, menurut zona orangnya; yang zonanya lebih maju bisa sudah "besok".
      terakhir: hari.get(x.id)?.findLast((d) => d >= awal && d <= tambahHari(hariIni, 1)) ?? null,
      minta: i.minta === seninDari(tanggalLokal(Date.now(), i.zona)),
    }
  })
  const surat = (await semua(q(env, 'SELECT id, dari, baris, teks FROM teman_surat WHERE untuk = ? ORDER BY dikirim', orang.id))).filter((s) => h.teman.has(s.dari))
  const diblokir = await semua(q(env, 'SELECT o.id, o.nama FROM teman_blokir b JOIN orang o ON o.id = b.diblokir WHERE b.orang_id = ?', orang.id))
  return {
    profil: { tahu: !!saya.tahu, cari: !saya.tutup, hari: !saya.sembunyi, minta: saya.minta === seninDari(hariIni) },
    kode: await kodeSaya(env, orang.id, saya),
    hariIni,
    teman: teman.toSorted((a, b) => a.nama.localeCompare(b.nama, 'id')),
    pengikut: h.pengikut,
    menunggu: h.menunggu,
    diblokir: diblokir.map((x) => ({ id: x.id, nama: namaDepan(x.nama) })),
    surat: surat.map((s) => ({ ...s, nama: h.teman.get(s.dari).nama })),
  }
}

/** Daftar orang yang juga belajar: teman dari teman di atas, lalu yang terbaru. Hanya nama depan. */
async function cari(env, orang, kata) {
  if (!tampil(await profil(env, orang.id)) || (await dilaporkan(env, orang.id))) return []
  const h = await hubungan(env, orang)
  const calon = await semua(q(env, `SELECT o.id, o.nama FROM teman_profil p JOIN orang o ON o.id = p.orang_id AND o.aktif = 1
    WHERE p.tahu = 1 AND p.tutup = 0 AND o.id != ?1 AND (SELECT count(*) FROM teman_lapor l WHERE l.dilapor = o.id) < ?2
    ORDER BY o.dibuat DESC LIMIT 500`, orang.id, MAKS_LAPOR))
  // Teman dari teman: diikuti oleh orang yang sudah saling mengikuti.
  const lewat = new Map()
  if (h.teman.size) {
    const baris = await semua(q(env, 'SELECT orang_id, diikuti FROM teman_ikuti WHERE orang_id IN (SELECT value FROM json_each(?))', JSON.stringify([...h.teman.keys()])))
    for (const r of baris) if (!lewat.has(r.diikuti)) lewat.set(r.diikuti, h.teman.get(r.orang_id).nama)
  }
  const dicari = kata.trim().toLowerCase().slice(0, 40)
  return calon
    .filter((x) => !h.blokir.has(x.id) && namaDepan(x.nama).toLowerCase().startsWith(dicari))
    .map((x) => ({ id: x.id, nama: namaDepan(x.nama), lewat: lewat.get(x.id) ?? null, diikuti: h.diikuti.has(x.id), mengikuti: h.mengikuti.has(x.id) }))
    // Tanpa kata cari, yang sudah berhubungan ada di bagian lain halaman: jangan sampai memakan tempat.
    .filter((x) => dicari || !x.mengikuti)
    .toSorted((a, b) => Number(a.diikuti) - Number(b.diikuti) || Number(!a.lewat) - Number(!b.lewat))
    .slice(0, HASIL_CARI)
}

/** Ikuti satu arah, sampai batasnya. Satu pernyataan, jadi dua ketukan bersamaan tidak melewati batas. */
const ikuti = (env, dari, ke) => q(env, 'INSERT OR IGNORE INTO teman_ikuti (orang_id, diikuti) SELECT ?1, ?2 WHERE (SELECT count(*) FROM teman_ikuti WHERE orang_id = ?1) < ?3', dari, ke, MAKS_IKUTI)
const sudahIkut = (env, dari, ke) => q(env, 'SELECT 1 FROM teman_ikuti WHERE orang_id = ? AND diikuti = ?', dari, ke).first()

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
  // Untuk tombol kepala layar: jumlah surat yang belum dibuka, dan apakah pemberitahuannya sudah dijawab.
  if (satu === 'tanda' && n === 2 && m === 'GET') {
    const [{ teman }, saya] = await Promise.all([hubungan(env, orang), profil(env, orang.id)])
    const surat = await semua(q(env, 'SELECT dari FROM teman_surat WHERE untuk = ?', orang.id))
    return json({ surat: surat.filter((s) => teman.has(s.dari)).length, tahu: !!saya.tahu })
  }

  // ---- Tautan undangan ----
  // Kode dikirim di badan permintaan, supaya tidak tercatat di log alamat.
  if ((satu === 'undangan' || satu === 'gabung') && n === 2 && m === 'POST') {
    const b = await bacaJson(request)
    const o = KODE.test(b?.kode ?? '') && await q(env, 'SELECT o.id, o.nama FROM teman_profil p JOIN orang o ON o.id = p.orang_id AND o.aktif = 1 WHERE p.kode = ?', b.kode).first()
    const h = await hubungan(env, orang)
    const sudah = o && h.teman.has(o.id)
    if (!o || h.blokir.has(o.id) || (!sudah && o.id !== orang.id && ((await dilaporkan(env, orang.id)) || (await dilaporkan(env, o.id))))) return galat(404, 'Undangan ini tidak berlaku lagi.')
    if (satu === 'undangan') return json({ nama: namaDepan(o.nama), sudah, sendiri: o.id === orang.id })
    if (o.id === orang.id) return galat(400, 'Isian tidak sah')
    await env.UTAMA.batch([ikuti(env, orang.id, o.id), ikuti(env, o.id, orang.id)])
    if (!(await sudahIkut(env, orang.id, o.id)) || !(await sudahIkut(env, o.id, orang.id))) return galat(409, 'Kamu sudah mengikuti terlalu banyak orang.')
    return beres()
  }

  // `cari`: tampil di daftar; `hari`: hari belajar terlihat teman; `tahu`: pemberitahuan dijawab OK.
  if (satu === 'saya' && n === 2 && m === 'PUT') {
    const b = await bacaJson(request)
    if (typeof b?.cari === 'boolean') await env.UTAMA.batch([ubahProfil(env, orang.id, 'tutup', b.cari ? 0 : 1), ubahProfil(env, orang.id, 'tahu', 1)])
    else if (typeof b?.hari === 'boolean') await ubahProfil(env, orang.id, 'sembunyi', b.hari ? 0 : 1).run()
    else if (typeof b?.minta === 'boolean') await ubahProfil(env, orang.id, 'minta', b.minta ? seninDari(tanggalLokal(Date.now(), orang.zona)) : null).run()
    else if (b?.tahu === true) await ubahProfil(env, orang.id, 'tahu', 1).run()
    else return galat(400, 'Isian tidak sah')
    return beres()
  }

  // ---- Daftar dan ikuti ----
  if (satu === 'jelajah' && n === 2 && m === 'GET') return json({ orang: await cari(env, orang, new URL(request.url).searchParams.get('q') ?? '') })
  if (satu === 'ikuti' && n === 3 && m === 'PUT') {
    if (dua === orang.id) return galat(400, 'Isian tidak sah')
    const [saya, dia, blokir, balik] = await Promise.all([
      profil(env, orang.id), profil(env, dua), terblokir(env, orang.id), sudahIkut(env, dua, orang.id),
    ])
    // Mengikuti balik selalu boleh; selain itu keduanya harus tampil di daftar.
    if (blokir.has(dua) || !(balik || (tampil(saya) && tampil(dia) && !(await dilaporkan(env, orang.id)) && !(await dilaporkan(env, dua))))) return galat(404, 'Orang ini tidak bisa diikuti.')
    const { meta } = await ikuti(env, orang.id, dua).run()
    if (!meta.changes && !(await sudahIkut(env, orang.id, dua))) return galat(409, 'Kamu sudah mengikuti terlalu banyak orang.')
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
