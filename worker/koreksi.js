// Koreksi dengan ketuk kata (F4) dan kartu koreksi (F5).
// Ustadz mengetuk kata -> kartu terbentuk dengan satu permintaan. Draf tersimpan di server setiap kali;
// peserta baru melihatnya setelah "Kirim koreksi". Bentuk benar kartu adalah SALINAN saat kartu dibuat/disetujui.
import { pesanKoreksi } from './pengingat.js'
import namaSurah from '../data/matn/nama-surah.json'
import { kunciKetat, nfc } from '../src/lib/matn/kunci.js'
import { ambilCek } from './cek.js'
import { adalah } from './izin.js'
import { bacaJson, galat, idAcak, json } from './util.js'

export const MUNDUR_MS = 5000 // [Asumsi] posisi waktu dimundurkan karena ketukan terjadi sesudah kesalahan terdengar
export const KATEGORI = ['irab', 'sukun-berlebih', 'sharaf-wazan', 'sharaf-jenis', 'makna', 'huruf', 'lain']
const JENDELA_KONTEKS = 8
const HARAKAT = /[\u064B-\u0652]/
const NAMA_SURAH_BALIK = Object.fromEntries(Object.entries(namaSurah).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [v, k]))

const urai = (r) => ({ ...r, kata_ids: JSON.parse(r.kata_ids), bentuk: JSON.parse(r.bentuk), usulan: r.usulan ? JSON.parse(r.usulan) : null, konteks: JSON.parse(r.konteks) })

/** Potong konteks di sekitar kata kartu dalam satu nomor/judul, simpan sebagai salinan. */
async function buatSnapshot(env, kataIds) {
  const kata = []
  for (const id of kataIds) kata.push(await env.UTAMA.prepare('SELECT * FROM kata WHERE id = ?').bind(id).first())
  const pertama = kata[0]
  const { results: butir } = await env.UTAMA.prepare('SELECT id, gundul, berharakat, disetujui FROM kata WHERE halaman_id = ? AND butir = ? ORDER BY urut').bind(pertama.halaman_id, pertama.butir).all()
  const posisi = kataIds.map((id) => butir.findIndex((x) => x.id === id))
  const awal = Math.max(0, Math.min(...posisi) - JENDELA_KONTEKS), akhir = Math.min(butir.length, Math.max(...posisi) + JENDELA_KONTEKS + 1)
  const potong = butir.slice(awal, akhir)
  const bentuk = kata.map((k) => (k.berharakat && k.disetujui ? k.berharakat : null))
  const ayat = kata.find((k) => k.posisi_mushaf)?.posisi_mushaf?.split(':')
  return {
    bentuk, status: bentuk.every(Boolean) ? 'lengkap' : 'belum',
    konteks: { letak: pertama.letak, gundul: potong.map((x) => x.gundul), harakat: potong.map((x) => (x.berharakat && x.disetujui ? x.berharakat : null)), idx: posisi.map((i) => i - awal) },
    rujukan: ayat ? `${ayat[0]}:${ayat[1]}` : null,
  }
}

const ambilKoreksi = (env, id) => env.UTAMA.prepare(`SELECT k.*, s.id AS s_id, s.status AS s_status, s.rekaman_id, s.durasi_ms, s.sesudah_harakat, s.penugasan_id, p.orang_id AS peserta_id, p.halaman_id, o.nama AS peserta_nama
  FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id JOIN orang o ON o.id = p.orang_id WHERE k.id = ?`).bind(id).first()

/** Bentuk kartu untuk dikirim ke klien. `pemilik` = peserta pemilik setoran: usulan hanya miliknya dan ustadz. */
function bentukKartu(c, rekamanAda, rekamanBagian = []) {
  const k = urai(c)
  const [surah, ayat] = k.rujukan ? k.rujukan.split(':') : []
  return {
    id: k.id, kata_ids: k.kata_ids, waktu_ms: k.waktu_ms, kategori: k.kategori, teks: k.teks, dibaca: k.dibaca,
    bentuk: k.bentuk, bentuk_status: k.bentuk_status, usulan: k.usulan, konteks: k.konteks,
    rujukan: k.rujukan, nama_surah: surah ? NAMA_SURAH_BALIK[surah] ?? null : null, ayat: ayat ? Number(ayat) : null,
    suara_id: k.suara_id ?? null, bacaan_ada: rekamanAda, rekaman_bagian: rekamanBagian,
  }
}

async function halamanUntuk(env, halamanId, istimewa) {
  const { results } = await env.UTAMA.prepare('SELECT * FROM kata WHERE halaman_id = ? ORDER BY urut').bind(halamanId).all()
  const butir = []
  for (const k of results) {
    const b = (butir[k.butir] ??= { butir: k.butir, letak: k.letak, jenis: k.letak === 'Judul' ? 'judul' : 'nomor', bagian: [] })
    const g = (b.bagian[k.bagian] ??= { bagian: k.bagian, jenis: k.jenis, kata: [] })
    g.kata.push(istimewa ? { id: k.id, gundul: k.gundul, berharakat: k.berharakat && k.disetujui ? k.berharakat : null } : { id: k.id, gundul: k.gundul })
  }
  return butir.filter(Boolean).map((b) => ({ ...b, bagian: b.bagian.filter(Boolean) }))
}

async function muatKoreksi(env, kor, orang) {
  const istimewa = adalah(orang, 'ustadz')
  const { results } = await env.UTAMA.prepare('SELECT * FROM kartu WHERE koreksi_id = ? AND dihapus = 0 ORDER BY dibuat, id').bind(kor.id).all()
  const rek = await env.UTAMA.prepare('SELECT audio_dihapus, bagian FROM rekaman WHERE id = ?').bind(kor.rekaman_id).first()
  const ada = !!rek && !rek.audio_dihapus
  const h = await env.UTAMA.prepare('SELECT h.cetak_awal, h.cetak_akhir, ki.judul FROM halaman h JOIN kitab ki ON ki.id = h.kitab_id WHERE h.id = ?').bind(kor.halaman_id).first()
  return {
    id: kor.id, status: kor.status, setoran_id: kor.setoran_id, peserta: { id: kor.peserta_id, nama: kor.peserta_nama },
    halaman: { id: kor.halaman_id, label: h.cetak_awal === h.cetak_akhir ? `hlm. ${h.cetak_awal}` : `hlm. ${h.cetak_awal}–${h.cetak_akhir}`, kitab: h.judul },
    dikirim: kor.dikirim, dibuka: kor.dibuka,
    catatan_teks: kor.catatan_teks, catatan_rekaman_id: kor.catatan_rekaman_id,
    rekaman: { id: kor.rekaman_id, ada, bagian: ada ? JSON.parse(rek.bagian ?? '[]').map((b) => ({ durasiMs: b.durasiMs, format: b.format })) : [] },
    ...(istimewa ? { cek: { ...(await ambilCek(env, kor.penugasan_id)), sesudah_harakat: !!kor.sesudah_harakat } } : {}),
    butir: await halamanUntuk(env, kor.halaman_id, istimewa),
    kartu: results.map((c) => bentukKartu(c, ada, ada ? JSON.parse(rek.bagian ?? '[]').map((b) => b.durasiMs) : [])),
  }
}

const periksaBentuk = (bentuk, gundulKata) =>
  Array.isArray(bentuk) && bentuk.length === gundulKata.length && bentuk.every((b, i) => typeof b === 'string' && HARAKAT.test(b) && kunciKetat(b) === kunciKetat(gundulKata[i]))

export async function ruteKoreksi(request, env, p, orang) {
  const m = request.method
  const ustadz = adalah(orang, 'ustadz')

  // Mulai (atau lanjutkan) koreksi sebuah setoran
  if (p[0] === 'setoran' && p[2] === 'koreksi' && p[3] === 'mulai' && m === 'POST') {
    if (!ustadz) return galat(403, 'Khusus ustadz')
    const s = await env.UTAMA.prepare('SELECT * FROM setoran WHERE id = ?').bind(p[1]).first()
    if (!s) return galat(404, 'Setoran tidak ada')
    let kor = await env.UTAMA.prepare('SELECT id FROM koreksi WHERE setoran_id = ?').bind(s.id).first()
    if (!kor) {
      const id = idAcak('c')
      await env.UTAMA.batch([
        env.UTAMA.prepare('INSERT INTO koreksi (id, setoran_id, ustadz_id) VALUES (?, ?, ?)').bind(id, s.id, orang.id),
        env.UTAMA.prepare("UPDATE setoran SET status = 'sedang-dikoreksi', mulai_koreksi = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND status = 'sudah-setor'").bind(s.id),
      ])
      kor = { id }
    }
    return json({ id: kor.id })
  }

  // Koreksi milik peserta: daftar, Buku Koreksi
  if (p[0] === 'saya' && p[1] === 'koreksi' && m === 'GET') {
    const { results } = await env.UTAMA.prepare(`SELECT k.id, k.dikirim, k.dibuka, h.cetak_awal, h.cetak_akhir, (SELECT COUNT(*) FROM kartu c WHERE c.koreksi_id = k.id AND c.dihapus = 0) AS jumlah_kartu
      FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id JOIN halaman h ON h.id = p.halaman_id
      WHERE p.orang_id = ? AND k.status = 'terkirim' ORDER BY k.dikirim DESC`).bind(orang.id).all()
    return json(results.map((r) => ({ id: r.id, dikirim: r.dikirim, dibuka: r.dibuka, jumlah_kartu: r.jumlah_kartu, halaman: r.cetak_awal === r.cetak_akhir ? `hlm. ${r.cetak_awal}` : `hlm. ${r.cetak_awal}–${r.cetak_akhir}` })))
  }
  if (p[0] === 'buku-koreksi' && m === 'GET') {
    const q = new URL(request.url).searchParams
    const { results } = await env.UTAMA.prepare(`SELECT c.*, h.id AS halaman_id, h.cetak_awal, h.cetak_akhir, s.rekaman_id, k.dikirim
      FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id JOIN halaman h ON h.id = p.halaman_id
      WHERE p.orang_id = ? AND k.status = 'terkirim' AND c.dihapus = 0 ORDER BY k.dikirim DESC, c.dibuat`).bind(orang.id).all()
    const kat = q.get('kategori'), hal = q.get('halaman')
    const rekamanAda = {}
    const kartu = []
    for (const c of results) {
      if (kat && (kat === 'tanpa' ? c.kategori : c.kategori !== kat)) continue
      if (hal && c.halaman_id !== hal) continue
      if (!(c.rekaman_id in rekamanAda)) {
        const r = await env.UTAMA.prepare('SELECT audio_dihapus, bagian FROM rekaman WHERE id = ?').bind(c.rekaman_id).first()
        rekamanAda[c.rekaman_id] = { ada: !!r && !r.audio_dihapus, bagian: r && !r.audio_dihapus ? JSON.parse(r.bagian ?? '[]').map((b) => b.durasiMs) : [] }
      }
      kartu.push({ ...bentukKartu(c, rekamanAda[c.rekaman_id].ada, rekamanAda[c.rekaman_id].bagian), koreksi_id: c.koreksi_id, rekaman_id: c.rekaman_id, halaman_id: c.halaman_id, halaman: c.cetak_awal === c.cetak_akhir ? `hlm. ${c.cetak_awal}` : `hlm. ${c.cetak_awal}–${c.cetak_akhir}` })
    }
    return json({ kategori: KATEGORI, kartu })
  }
  // Ustadz: bentuk benar yang menunggu persetujuan
  if (p[0] === 'ustadz' && p[1] === 'menunggu-bentuk' && m === 'GET') {
    if (!ustadz) return galat(403, 'Khusus ustadz')
    const { results } = await env.UTAMA.prepare(`SELECT c.*, o.nama AS peserta FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id JOIN orang o ON o.id = p.orang_id
      WHERE c.dihapus = 0 AND c.bentuk_status = 'menunggu' ORDER BY c.dibuat`).all()
    const hasil = []
    for (const c of results) {
      const kk = urai(c)
      const gundul = []
      for (const id of kk.kata_ids) gundul.push((await env.UTAMA.prepare('SELECT gundul FROM kata WHERE id = ?').bind(id).first()).gundul)
      hasil.push({ ...bentukKartu(c, true), peserta: c.peserta, koreksi_id: c.koreksi_id, gundul })
    }
    return json(hasil)
  }

  // Koreksi: baca
  if (p[0] === 'koreksi' && p.length === 2 && m === 'GET') {
    const kor = await ambilKoreksi(env, p[1])
    if (!kor) return galat(404, 'Koreksi tidak ada')
    const pemilik = kor.peserta_id === orang.id && kor.status === 'terkirim'
    if (!ustadz && !pemilik) return galat(404, 'Koreksi tidak ada')
    return json(await muatKoreksi(env, kor, orang))
  }
  // Peserta membuka koreksi
  if (p[0] === 'koreksi' && p[2] === 'dibuka' && m === 'POST') {
    const kor = await ambilKoreksi(env, p[1])
    if (!kor || kor.peserta_id !== orang.id || kor.status !== 'terkirim') return galat(404, 'Koreksi tidak ada')
    if (!kor.dibuka) await env.UTAMA.batch([
      env.UTAMA.prepare("UPDATE koreksi SET dibuka = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(kor.id),
      env.UTAMA.prepare("UPDATE setoran SET status = 'sudah-dibuka' WHERE id = ?").bind(kor.s_id),
    ])
    return json({ dibuka: true })
  }

  // Peserta menyusun bentuk benar untuk kartu tanpa harakat (jalur cadangan)
  if (p[0] === 'kartu' && p[2] === 'usulan' && m === 'PUT') {
    const c = await env.UTAMA.prepare(`SELECT c.*, p.orang_id AS peserta_id, k.status AS k_status FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id WHERE c.id = ? AND c.dihapus = 0`).bind(p[1]).first()
    if (!c || c.peserta_id !== orang.id || c.k_status !== 'terkirim') return galat(404, 'Kartu tidak ada')
    if (c.bentuk_status === 'lengkap') return galat(409, 'Bentuk benar kartu ini sudah ada')
    const b = await bacaJson(request)
    const kk = urai(c)
    const gundul = []
    for (const id of kk.kata_ids) gundul.push((await env.UTAMA.prepare('SELECT gundul FROM kata WHERE id = ?').bind(id).first()).gundul)
    const bentuk = Array.isArray(b?.bentuk) ? b.bentuk.map((x) => (typeof x === 'string' ? nfc(x) : x)) : null
    if (!periksaBentuk(bentuk, gundul)) return galat(422, 'Setiap kata harus memuat harakat dan hurufnya sama dengan teks matn')
    await env.UTAMA.prepare("UPDATE kartu SET usulan = ?, bentuk_status = 'menunggu' WHERE id = ?").bind(JSON.stringify(bentuk), c.id).run()
    return json({ bentuk_status: 'menunggu' })
  }

  // ---- Sisanya khusus ustadz
  if (p[0] !== 'koreksi' && p[0] !== 'kartu') return null
  if (!ustadz) return galat(403, 'Khusus ustadz')

  if (p[0] === 'koreksi' && p[2] === 'kartu' && m === 'POST') {
    const kor = await ambilKoreksi(env, p[1])
    if (!kor) return galat(404, 'Koreksi tidak ada')
    const b = await bacaJson(request)
    const kataId = Number(b?.kata_id)
    const kata = Number.isInteger(kataId) && await env.UTAMA.prepare('SELECT id, butir FROM kata WHERE id = ? AND halaman_id = ?').bind(kataId, kor.halaman_id).first()
    if (!kata) return galat(404, 'Kata tidak ada di halaman ini')
    // Mengetuk kata yang sudah ditandai membuka kartunya, bukan membuat kartu ganda.
    const { results: ada } = await env.UTAMA.prepare('SELECT * FROM kartu WHERE koreksi_id = ? AND dihapus = 0').bind(kor.id).all()
    const sama = ada.find((c) => JSON.parse(c.kata_ids).includes(kataId))
    if (sama) return json({ kartu: bentukKartu(sama, true), baru: false })
    const raw = Number(b.waktu_ms)
    const waktu = Number.isFinite(raw) ? Math.max(0, Math.round(raw - MUNDUR_MS)) : 0
    const snap = await buatSnapshot(env, [kataId])
    const id = idAcak('k')
    await env.UTAMA.prepare('INSERT INTO kartu (id, koreksi_id, kata_ids, waktu_ms, bentuk, bentuk_status, konteks, rujukan) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, kor.id, JSON.stringify([kataId]), waktu, JSON.stringify(snap.bentuk), snap.status, JSON.stringify(snap.konteks), snap.rujukan).run()
    return json({ kartu: bentukKartu(await env.UTAMA.prepare('SELECT * FROM kartu WHERE id = ?').bind(id).first(), true), baru: true }, 201)
  }
  if (p[0] === 'koreksi' && p.length === 2 && m === 'PUT') {
    const kor = await ambilKoreksi(env, p[1])
    if (!kor) return galat(404, 'Koreksi tidak ada')
    const b = await bacaJson(request) ?? {}
    if (b.catatan_rekaman_id) {
      const r = await env.UTAMA.prepare("SELECT 1 FROM rekaman WHERE id = ? AND pemilik = ? AND jenis = 'catatan' AND status = 'utuh'").bind(b.catatan_rekaman_id, orang.id).first()
      if (!r) return galat(422, 'Rekaman catatan tidak sah')
    }
    await env.UTAMA.prepare('UPDATE koreksi SET catatan_teks = ?, catatan_rekaman_id = ? WHERE id = ?')
      .bind(b.catatan_teks === undefined ? kor.catatan_teks : (String(b.catatan_teks ?? '').slice(0, 4000) || null), b.catatan_rekaman_id === undefined ? kor.catatan_rekaman_id : b.catatan_rekaman_id, kor.id).run()
    return json({ id: kor.id })
  }
  if (p[0] === 'koreksi' && p[2] === 'kirim' && m === 'POST') {
    const kor = await ambilKoreksi(env, p[1])
    if (!kor) return galat(404, 'Koreksi tidak ada')
    if (kor.status !== 'terkirim') { await env.UTAMA.batch([
      env.UTAMA.prepare("UPDATE koreksi SET status = 'terkirim', dikirim = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(kor.id),
      env.UTAMA.prepare("UPDATE setoran SET status = 'sudah-dikoreksi' WHERE id = ? AND status IN ('sudah-setor', 'sedang-dikoreksi')").bind(kor.s_id),
    ]); await pesanKoreksi(env, kor.id) }
    return json({ status: 'terkirim' })
  }
  if (p[0] === 'koreksi' && p[2] === 'aktif' && m === 'POST') {
    const b = await bacaJson(request)
    const detik = Math.max(0, Math.min(30, Math.round(Number(b?.detik) || 0)))
    await env.UTAMA.prepare('UPDATE koreksi SET detik_aktif = detik_aktif + ? WHERE id = ?').bind(detik, p[1]).run()
    return json({ ok: true })
  }

  if (p[0] === 'kartu' && p.length === 2) {
    const c = await env.UTAMA.prepare('SELECT c.*, k.setoran_id FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id WHERE c.id = ?').bind(p[1]).first()
    if (!c) return galat(404, 'Kartu tidak ada')
    if (m === 'DELETE') { await env.UTAMA.prepare('UPDATE kartu SET dihapus = 1 WHERE id = ?').bind(c.id).run(); return json({ dihapus: c.id }) }
    if (m === 'PATCH') {
      const b = await bacaJson(request) ?? {}
      if (b.kategori !== undefined && b.kategori !== null && !KATEGORI.includes(b.kategori)) return galat(400, 'Kategori tidak dikenal')
      if (b.suara_id) {
        const r = await env.UTAMA.prepare("SELECT 1 FROM rekaman WHERE id = ? AND pemilik = ? AND jenis = 'penjelasan' AND status = 'utuh'").bind(b.suara_id, orang.id).first()
        if (!r) return galat(422, 'Rekaman penjelasan tidak sah')
      }
      const pilih = (nama, lama) => (b[nama] === undefined ? lama : b[nama])
      await env.UTAMA.prepare('UPDATE kartu SET kategori = ?, suara_id = ?, teks = ?, dibaca = ? WHERE id = ?')
        .bind(pilih('kategori', c.kategori), pilih('suara_id', c.suara_id), b.teks === undefined ? c.teks : (String(b.teks ?? '').slice(0, 2000) || null), b.dibaca === undefined ? c.dibaca : (String(b.dibaca ?? '').slice(0, 500) || null), c.id).run()
      return json(bentukKartu(await env.UTAMA.prepare('SELECT * FROM kartu WHERE id = ?').bind(c.id).first(), true))
    }
  }
  // Gabungkan kata: tambah / lepas kata pada kartu
  if (p[0] === 'kartu' && p[2] === 'kata' && (m === 'POST' || m === 'DELETE')) {
    const c = await env.UTAMA.prepare('SELECT c.*, k.setoran_id, p.halaman_id FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id WHERE c.id = ? AND c.dihapus = 0').bind(p[1]).first()
    if (!c) return galat(404, 'Kartu tidak ada')
    let ids = JSON.parse(c.kata_ids)
    if (m === 'POST') {
      const b = await bacaJson(request)
      const id = Number(b?.kata_id)
      const kata = await env.UTAMA.prepare('SELECT id, butir FROM kata WHERE id = ? AND halaman_id = ?').bind(id, c.halaman_id).first()
      if (!kata) return galat(404, 'Kata tidak ada di halaman ini')
      const lain = await env.UTAMA.prepare('SELECT kata_ids FROM kartu WHERE koreksi_id = ? AND dihapus = 0 AND id != ?').bind(c.koreksi_id, c.id).all()
      if (lain.results.some((x) => JSON.parse(x.kata_ids).includes(id))) return galat(409, 'Kata ini sudah ada di kartu lain')
      const pertama = await env.UTAMA.prepare('SELECT butir FROM kata WHERE id = ?').bind(ids[0]).first()
      if (pertama.butir !== kata.butir) return galat(422, 'Kata yang digabung harus dalam nomor yang sama')
      if (!ids.includes(id)) ids.push(id)
    } else {
      ids = ids.filter((x) => x !== Number(p[3]))
      if (!ids.length) { await env.UTAMA.prepare('UPDATE kartu SET dihapus = 1 WHERE id = ?').bind(c.id).run(); return json({ dihapus: c.id }) }
    }
    // urutkan menurut urutan baca
    const marks = ids.map(() => '?').join(',')
    const { results: urut } = await env.UTAMA.prepare(`SELECT id FROM kata WHERE id IN (${marks}) ORDER BY urut`).bind(...ids).all()
    ids = urut.map((x) => x.id)
    const snap = await buatSnapshot(env, ids)
    await env.UTAMA.prepare("UPDATE kartu SET kata_ids = ?, bentuk = ?, bentuk_status = ?, konteks = ?, rujukan = ?, usulan = NULL WHERE id = ?")
      .bind(JSON.stringify(ids), JSON.stringify(snap.bentuk), snap.status, JSON.stringify(snap.konteks), snap.rujukan, c.id).run()
    return json(bentukKartu(await env.UTAMA.prepare('SELECT * FROM kartu WHERE id = ?').bind(c.id).first(), true))
  }
  // Ustadz menyetujui atau membetulkan bentuk benar usulan peserta
  if (p[0] === 'kartu' && p[2] === 'setujui' && m === 'POST') {
    const c = await env.UTAMA.prepare('SELECT * FROM kartu WHERE id = ? AND dihapus = 0').bind(p[1]).first()
    if (!c) return galat(404, 'Kartu tidak ada')
    const kk = urai(c)
    const b = await bacaJson(request)
    const dipakai = b?.bentuk ?? kk.usulan
    const gundul = []
    for (const id of kk.kata_ids) gundul.push((await env.UTAMA.prepare('SELECT gundul FROM kata WHERE id = ?').bind(id).first()).gundul)
    const bentuk = Array.isArray(dipakai) ? dipakai.map((x, i) => (typeof x === 'string' ? nfc(x) : kk.bentuk[i])) : null
    // Kata yang sudah punya bentuk dari lapis tidak diubah; hanya yang kosong diisi.
    const akhir = bentuk && gundul.map((_, i) => kk.bentuk[i] ?? bentuk[i])
    if (!akhir || !periksaBentuk(akhir, gundul)) return galat(422, 'Bentuk benar tidak sah (butuh harakat dan huruf yang sama)')
    const stmt = [env.UTAMA.prepare("UPDATE kartu SET bentuk = ?, bentuk_status = 'lengkap' WHERE id = ?").bind(JSON.stringify(akhir), c.id)]
    // Hasil yang disetujui mengisi lapis berharakat halaman untuk pemakaian berikutnya.
    kk.kata_ids.forEach((id, i) => { if (!kk.bentuk[i]) stmt.push(env.UTAMA.prepare("UPDATE kata SET berharakat = ?, asal = 'peserta', disetujui = 1 WHERE id = ? AND berharakat IS NULL").bind(akhir[i], id)) })
    await env.UTAMA.batch(stmt)
    return json(bentukKartu(await env.UTAMA.prepare('SELECT * FROM kartu WHERE id = ?').bind(c.id).first(), true))
  }
  return null
}
