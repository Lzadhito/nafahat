// Latihan harian: sesi ±5 menit, penilaian diri Ingat/Lupa, jadwal ulang menurut zona waktu peserta.
// Hasil latihan: pemilik; ustadz hanya melihat ringkasan (hari berlatih, persen ingat), bukan jawaban per kartu.
import { jatuhTempoBaru, susunSesi, tingkatBerikut, ATURAN } from '../src/lib/latihan.js'
import { selisihHari, tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { adalah } from './izin.js'
import { bacaJson, galat, json } from './util.js'

const SQL_KARTU = `SELECT c.id, c.konteks, c.bentuk, c.rujukan, c.kategori, c.teks, c.suara_id, c.dibuat, j.tingkat, j.jatuh_tempo
  FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id
  LEFT JOIN jadwal j ON j.kartu_id = c.id AND j.orang_id = ?1
  WHERE p.orang_id = ?1 AND k.status = 'terkirim' AND c.dihapus = 0 AND c.bentuk_status = 'lengkap'`

const bentukLatihan = (c) => ({ id: c.id, konteks: JSON.parse(c.konteks), bentuk: JSON.parse(c.bentuk), rujukan: c.rujukan, kategori: c.kategori, teks: c.teks, suara_id: c.suara_id, baru: !c.jatuh_tempo, tingkat: c.tingkat ?? 0 })

export async function hariIniDanKuota(env, orang, waktu = Date.now()) {
  const hariIni = tanggalLokal(waktu, orang.zona)
  const r = await env.UTAMA.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(baru), 0) AS baru FROM latihan_riwayat WHERE orang_id = ? AND tanggal = ?').bind(orang.id, hariIni).first()
  return { hariIni, sudah: { total: r.total, baru: r.baru } }
}

export async function sesiUntuk(env, orang, waktu = Date.now()) {
  const { hariIni, sudah } = await hariIniDanKuota(env, orang, waktu)
  const { results } = await env.UTAMA.prepare(SQL_KARTU).bind(orang.id).all()
  const sesi = susunSesi(results, hariIni, sudah)
  return { tanggal: hariIni, sudah, jumlah_kartu: results.length, kartu: sesi.map(bentukLatihan) }
}

/** Catat satu jawaban dan jadwalkan ulang. Idempoten menurut `kunci`. */
async function catatJawaban(env, orang, j) {
  if (!j || typeof j.kunci !== 'string' || !/^[A-Za-z0-9_-]{8,64}$/.test(j.kunci) || !['ingat', 'lupa'].includes(j.hasil)) return { galat: 'Jawaban tidak sah' }
  const ada = await env.UTAMA.prepare('SELECT hasil, jatuh_tempo, tingkat_sesudah FROM latihan_riwayat WHERE kunci = ? AND orang_id = ?').bind(j.kunci, orang.id).first()
  if (ada) return { kunci: j.kunci, hasil: ada.hasil, jatuh_tempo: ada.jatuh_tempo, tingkat: ada.tingkat_sesudah, ulang: true }
  const kartu = await env.UTAMA.prepare(`${SQL_KARTU} AND c.id = ?2`).bind(orang.id, String(j.kartu_id)).first()
  if (!kartu) return { galat: 'Kartu tidak ada', status: 404 }
  // Jawaban yang tertunda (offline) memakai waktu aslinya, dibatasi 7 hari ke belakang dan tidak di masa depan.
  const sekarangMs = Date.now()
  let waktu = Date.parse(j.waktu)
  if (!Number.isFinite(waktu) || waktu > sekarangMs || waktu < sekarangMs - 7 * 86400000) waktu = sekarangMs
  const tanggal = tanggalLokal(waktu, orang.zona)
  const sebelum = kartu.tingkat ?? 0
  const sesudah = tingkatBerikut(sebelum, j.hasil)
  const tempo = jatuhTempoBaru(tanggal, sesudah)
  const iso = new Date(waktu).toISOString()
  const stmt = [env.UTAMA.prepare('INSERT INTO latihan_riwayat (kunci, orang_id, kartu_id, waktu, tanggal, hasil, baru, tingkat_sebelum, tingkat_sesudah, jatuh_tempo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(j.kunci, orang.id, kartu.id, iso, tanggal, j.hasil, kartu.jatuh_tempo ? 0 : 1, sebelum, sesudah, tempo)]
  // Jawaban lama yang tiba terlambat tidak menimpa jadwal dari jawaban yang lebih baru.
  const jad = await env.UTAMA.prepare('SELECT terakhir FROM jadwal WHERE orang_id = ? AND kartu_id = ?').bind(orang.id, kartu.id).first()
  if (!jad || jad.terakhir <= iso) stmt.push(env.UTAMA.prepare('INSERT INTO jadwal (orang_id, kartu_id, tingkat, jatuh_tempo, terakhir) VALUES (?, ?, ?, ?, ?) ON CONFLICT (orang_id, kartu_id) DO UPDATE SET tingkat = excluded.tingkat, jatuh_tempo = excluded.jatuh_tempo, terakhir = excluded.terakhir')
    .bind(orang.id, kartu.id, sesudah, tempo, iso))
  await env.UTAMA.batch(stmt)
  return { kunci: j.kunci, hasil: j.hasil, jatuh_tempo: tempo, tingkat: sesudah }
}

export async function ruteLatihan(request, env, p, orang) {
  const m = request.method
  if (p[0] === 'latihan') {
    if (!adalah(orang, 'peserta')) return galat(403, 'Khusus peserta')
    if (p[1] === 'sesi' && m === 'GET') return json(await sesiUntuk(env, orang))
    if (p[1] === 'bebas' && m === 'GET') {
      // Ulangan bebas: tidak mengubah jadwal (klien tidak mengirim jawaban).
      const { results } = await env.UTAMA.prepare(SQL_KARTU).bind(orang.id).all()
      const acak = results.map((k) => ({ k, r: crypto.getRandomValues(new Uint32Array(1))[0] })).sort((a, b) => a.r - b.r).slice(0, ATURAN.maksSesi).map((x) => bentukLatihan(x.k))
      return json({ kartu: acak })
    }
    if (p[1] === 'jawab' && m === 'POST') {
      const b = await bacaJson(request)
      const daftar = Array.isArray(b?.jawaban) ? b.jawaban.slice(0, 50) : [b]
      const hasil = []
      for (const j of daftar) {
        const r = await catatJawaban(env, orang, j)
        if (r.galat) { if (!Array.isArray(b?.jawaban)) return galat(r.status ?? 400, r.galat); hasil.push({ kunci: j?.kunci, galat: r.galat }) } else hasil.push(r)
      }
      return json({ hasil })
    }
    if (p[1] === 'ringkasan' && m === 'GET') return json(await ringkasanPeserta(env, orang))
  }
  if (p[0] === 'ustadz' && p[1] === 'latihan' && m === 'GET') {
    if (!adalah(orang, 'ustadz')) return galat(403, 'Khusus ustadz')
    const { results } = await env.UTAMA.prepare("SELECT * FROM orang WHERE aktif = 1 AND peran LIKE '%peserta%' ORDER BY nama").all()
    const hasil = []
    for (const o of results) hasil.push({ id: o.id, nama: o.nama, ...(await ringkasanPeserta(env, { id: o.id, zona: o.zona })) })
    return json(hasil)
  }
  return null
}

/** Ringkasan: hanya hitungan, tidak ada jawaban per kartu. */
export async function ringkasanPeserta(env, orang) {
  const hariIni = tanggalLokal(Date.now(), orang.zona)
  const awal = tambahHari(hariIni, -6)
  const { results } = await env.UTAMA.prepare('SELECT tanggal, hasil FROM latihan_riwayat WHERE orang_id = ? AND tanggal >= ?').bind(orang.id, awal).all()
  const hari = new Set(results.map((r) => r.tanggal))
  const ingat = results.filter((r) => r.hasil === 'ingat').length
  const terakhir = await env.UTAMA.prepare('SELECT MAX(tanggal) AS t FROM latihan_riwayat WHERE orang_id = ?').bind(orang.id).first()
  const kartu = await env.UTAMA.prepare(SQL_KARTU).bind(orang.id).all()
  return {
    hari_berlatih_7: hari.size, jawaban_7: results.length, persen_ingat_7: results.length ? Math.round((100 * ingat) / results.length) : null,
    terakhir: terakhir.t, hari_sejak_terakhir: terakhir.t ? selisihHari(terakhir.t, hariIni) : null,
    jumlah_kartu: kartu.results.length, jatuh_tempo: kartu.results.filter((k) => k.jatuh_tempo && k.jatuh_tempo <= hariIni).length,
  }
}

