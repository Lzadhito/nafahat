// Pengingat (F7): keputusan ada di src/lib/pengingat.js; di sini hanya mengumpulkan data, menaruh pesan
// ke kotak keluar (kanal bawaan: admin menyalin/mengirim lewat WhatsApp), dan membersihkan data lama.
// Juga ukuran keberhasilan untuk admin dan penilaian pekanan ustadz.
import { isiPesan, perluPengingatBatas, perluPengingatLatihan, perluPengingatUstadz } from '../src/lib/pengingat.js'
import { kamisPekan, tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { adalah } from './izin.js'
import { hariIniDanKuota, sesiUntuk } from './latihan.js'
import { hapusAudio } from './rekaman.js'
import { bacaJson, galat, idAcak, json } from './util.js'

export const MASA_SIMPAN_HARI = 90

/** Menaruh pesan; kunci yang sama tidak membuat pesan kedua. Mengembalikan true bila baru. */
export async function buatPesan(env, { untuk, kunci, jenis, isi, tautan }) {
  const r = await env.UTAMA.prepare('INSERT OR IGNORE INTO pesan (id, untuk, kunci, jenis, isi, tautan) VALUES (?, ?, ?, ?, ?, ?)').bind(idAcak('m'), untuk, kunci, jenis, isi, tautan).run()
  return r.meta.changes > 0
}

const labelHalaman = (a, b) => (a === b ? `hlm. ${a}` : `hlm. ${a}–${b}`)

/** Dipanggil saat penugasan baru dibuat. */
export async function pesanPenugasan(env, penugasanId) {
  const t = await env.UTAMA.prepare('SELECT p.orang_id, o.nama, o.ingat_aktif, h.cetak_awal, h.cetak_akhir FROM penugasan p JOIN orang o ON o.id = p.orang_id JOIN halaman h ON h.id = p.halaman_id WHERE p.id = ?').bind(penugasanId).first()
  if (!t || !t.ingat_aktif) return
  await buatPesan(env, { untuk: t.orang_id, kunci: `penugasan:${penugasanId}`, jenis: 'penugasan', isi: isiPesan.penugasan({ nama: t.nama, halaman: labelHalaman(t.cetak_awal, t.cetak_akhir) }), tautan: '/setor' })
}

/** Dipanggil saat koreksi benar-benar berpindah ke "terkirim". */
export async function pesanKoreksi(env, koreksiId) {
  const t = await env.UTAMA.prepare('SELECT p.orang_id, o.nama, o.ingat_aktif FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id JOIN orang o ON o.id = p.orang_id WHERE k.id = ?').bind(koreksiId).first()
  if (!t || !t.ingat_aktif) return
  await buatPesan(env, { untuk: t.orang_id, kunci: `koreksi:${koreksiId}`, jenis: 'koreksi', isi: isiPesan.koreksi({ nama: t.nama }), tautan: `/koreksi/${koreksiId}` })
}

/** Pekerjaan berkala (cron): pengingat menurut waktu, lalu pembersihan. Aman dijalankan berulang. */
export async function jalankanPengingat(env, sekarang = Date.now()) {
  const dibuat = { batas: 0, latihan: 0, ustadz: 0 }
  // Batas setor: sekali per penugasan, dalam 24 jam sebelum batas.
  const { results: tugas } = await env.UTAMA.prepare(`SELECT p.id, p.batas, p.orang_id, o.nama, o.ingat_aktif, h.cetak_awal, h.cetak_akhir, s.id AS setoran
    FROM penugasan p JOIN orang o ON o.id = p.orang_id AND o.aktif = 1 JOIN halaman h ON h.id = p.halaman_id LEFT JOIN setoran s ON s.penugasan_id = p.id WHERE p.batas > ?`).bind(new Date(sekarang).toISOString()).all()
  for (const t of tugas) {
    if (!t.ingat_aktif || !perluPengingatBatas({ sekarang, batas: t.batas, sudahSetor: !!t.setoran })) continue
    if (await buatPesan(env, { untuk: t.orang_id, kunci: `batas:${t.id}`, jenis: 'batas', isi: isiPesan.batas({ nama: t.nama, halaman: labelHalaman(t.cetak_awal, t.cetak_akhir) }), tautan: '/setor' })) dibuat.batas++
  }
  // Latihan harian dan antrean ustadz: menurut jam lokal masing-masing orang.
  const { results: orang } = await env.UTAMA.prepare('SELECT * FROM orang WHERE aktif = 1 AND ingat_aktif = 1').all()
  for (const o of orang) {
    const hari = tanggalLokal(sekarang, o.zona)
    if (adalah(o, 'peserta')) {
      const { sudah } = await hariIniDanKuota(env, o, sekarang)
      const jumlahKartu = sudah.total ? 0 : (await sesiUntuk(env, o, sekarang)).kartu.length
      if (perluPengingatLatihan({ sekarang, zona: o.zona, jamIngat: o.jam_ingat, ingatAktif: true, jumlahKartu, sudahBerlatihHariIni: sudah.total > 0 })
        && await buatPesan(env, { untuk: o.id, kunci: `latihan:${o.id}:${hari}`, jenis: 'latihan', isi: isiPesan.latihan({ nama: o.nama, jumlahKartu }), tautan: '/latihan' })) dibuat.latihan++
    }
    if (adalah(o, 'ustadz')) {
      const menunggu = (await env.UTAMA.prepare("SELECT COUNT(*) AS n FROM setoran WHERE status IN ('sudah-setor', 'sedang-dikoreksi')").first()).n
      if (perluPengingatUstadz({ sekarang, zona: o.zona, jamIngat: o.jam_ingat, ingatAktif: true, menunggu })
        && await buatPesan(env, { untuk: o.id, kunci: `ustadz:${o.id}:${hari}`, jenis: 'ustadz', isi: isiPesan.ustadz({ nama: o.nama, menunggu }), tautan: '/ustadz/antrean' })) dibuat.ustadz++
    }
  }
  return { ...dibuat, ...(await bersihkan(env, sekarang)) }
}

/**
 * Masa simpan: audio setoran dan catatan umum dihapus setelah 90 hari (kartu tetap, bacaan lama tidak bisa diputar).
 * Suara penjelasan ustadz pada kartu tetap ada selama kartunya ada. Pesan yang sudah dikirim dibuang setelah 90 hari.
 */
export async function bersihkan(env, sekarang = Date.now()) {
  const batas = new Date(sekarang - MASA_SIMPAN_HARI * 86400000).toISOString()
  const { results } = await env.UTAMA.prepare("SELECT id FROM rekaman WHERE jenis IN ('setoran', 'catatan') AND audio_dihapus IS NULL AND dibuat < ?").bind(batas).all()
  for (const r of results) await hapusAudio(env, r.id)
  const p = await env.UTAMA.prepare('DELETE FROM pesan WHERE terkirim IS NOT NULL AND terkirim < ?').bind(batas).run()
  return { audio_dihapus: results.length, pesan_dibuang: p.meta.changes }
}

const NILAI = ['lebih-ringan', 'sama', 'lebih-berat']

export async function ukuran(env, sekarang = Date.now()) {
  const q = async (sql, ...b) => (await env.UTAMA.prepare(sql).bind(...b).all()).results
  const awalLatihan = tambahHari(tanggalLokal(sekarang, 'Asia/Jakarta'), -28)
  const riwayat = await q('SELECT orang_id, tanggal FROM latihan_riwayat WHERE tanggal >= ? GROUP BY orang_id, tanggal', awalLatihan)
  const peserta = await q("SELECT id, nama FROM orang WHERE aktif = 1 AND peran LIKE '%peserta%' ORDER BY nama")
  const perPekan = new Map()
  for (const r of riwayat) { const k = `${r.orang_id}|${kamisPekan(r.tanggal)}`; perPekan.set(k, (perPekan.get(k) ?? 0) + 1) }
  const pekanLatihan = [...new Set(riwayat.map((r) => kamisPekan(r.tanggal)))].sort().reverse()
  return {
    waktu_koreksi: await q('SELECT p.pekan, COUNT(*) AS koreksi, ROUND(SUM(k.detik_aktif) / 60.0, 1) AS menit FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id GROUP BY p.pekan ORDER BY p.pekan DESC LIMIT 8'),
    setor_tepat_waktu: await q('SELECT p.pekan, COUNT(*) AS penugasan, SUM(CASE WHEN s.id IS NOT NULL AND s.dikirim <= p.batas THEN 1 ELSE 0 END) AS tepat FROM penugasan p LEFT JOIN setoran s ON s.penugasan_id = p.id GROUP BY p.pekan ORDER BY p.pekan DESC LIMIT 8'),
    koreksi_dibuka_48_jam: await q("SELECT p.pekan, COUNT(*) AS terkirim, SUM(CASE WHEN k.dibuka IS NOT NULL AND julianday(k.dibuka) - julianday(k.dikirim) <= 2 THEN 1 ELSE 0 END) AS dibuka FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id WHERE k.status = 'terkirim' GROUP BY p.pekan ORDER BY p.pekan DESC LIMIT 8"),
    kesalahan_per_kategori: await q("SELECT p.pekan, COALESCE(c.kategori, 'tanpa') AS kategori, COUNT(*) AS n FROM kartu c JOIN koreksi k ON k.id = c.koreksi_id JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id WHERE c.dihapus = 0 AND k.status = 'terkirim' GROUP BY p.pekan, kategori ORDER BY p.pekan DESC, n DESC LIMIT 60"),
    hari_latihan: { target: 4, pekan: pekanLatihan, peserta: peserta.map((o) => ({ id: o.id, nama: o.nama, per_pekan: Object.fromEntries(pekanLatihan.map((k) => [k, perPekan.get(`${o.id}|${k}`) ?? 0])) })) },
    penilaian_ustadz: await q('SELECT pekan, nilai, COUNT(*) AS n FROM penilaian GROUP BY pekan, nilai ORDER BY pekan DESC LIMIT 40'),
  }
}

export async function rutePengingat(request, env, p, orang) {
  const m = request.method
  if (p[0] === 'admin' && p[1] === 'pesan') {
    if (!adalah(orang, 'admin')) return galat(403, 'Khusus admin')
    if (p.length === 2 && m === 'GET') {
      const { results } = await env.UTAMA.prepare('SELECT m.id, m.untuk, o.nama, o.wa, m.jenis, m.isi, m.tautan, m.dibuat FROM pesan m JOIN orang o ON o.id = m.untuk WHERE m.terkirim IS NULL ORDER BY m.dibuat LIMIT 200').all()
      return json(results)
    }
    if (p.length === 4 && p[3] === 'terkirim' && m === 'POST') {
      const r = await env.UTAMA.prepare("UPDATE pesan SET terkirim = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND terkirim IS NULL").bind(p[2]).run()
      return r.meta.changes ? json({ ok: true }) : galat(404, 'Pesan tidak ada atau sudah ditandai')
    }
  }
  if (p[0] === 'admin' && p[1] === 'ukuran' && m === 'GET') {
    if (!adalah(orang, 'admin')) return galat(403, 'Khusus admin')
    return json(await ukuran(env))
  }
  if (p[0] === 'ustadz' && p[1] === 'penilaian') {
    if (!adalah(orang, 'ustadz')) return galat(403, 'Khusus ustadz')
    const pekan = kamisPekan(tanggalLokal(Date.now(), orang.zona))
    if (m === 'GET') return json({ pekan, nilai: (await env.UTAMA.prepare('SELECT nilai FROM penilaian WHERE pekan = ? AND orang_id = ?').bind(pekan, orang.id).first())?.nilai ?? null })
    if (m === 'PUT') {
      const b = await bacaJson(request)
      if (!NILAI.includes(b?.nilai)) return galat(400, 'Nilai tidak sah')
      await env.UTAMA.prepare('INSERT INTO penilaian (pekan, orang_id, nilai) VALUES (?, ?, ?) ON CONFLICT (pekan, orang_id) DO UPDATE SET nilai = excluded.nilai').bind(pekan, orang.id, b.nilai).run()
      return json({ pekan, nilai: b.nilai })
    }
  }
  return null
}
