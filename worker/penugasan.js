// Penugasan (ustadz memilih halaman tiap peserta) dan setoran (peserta mengirim rekaman bacaan).
import { batasBawaan, kamisPekan, tanggalLokal, ZONA_WIB } from '../src/lib/waktu.js'
import { pernahBuka } from './cek.js'
import { adalah } from './izin.js'
import { pesanPenugasan } from './pengingat.js'
import { hapusAudio } from './rekaman.js'
import { bacaJson, galat, idAcak, json } from './util.js'

const TANGGAL = /^\d{4}-\d{2}-\d{2}$/
export const pekanIni = (sekarang = Date.now()) => kamisPekan(tanggalLokal(sekarang, ZONA_WIB))

const SQL_PAPAN = `
  SELECT o.id AS orang_id, o.nama, o.zona, p.id AS penugasan_id, p.halaman_id, p.batas, h.cetak_awal, h.cetak_akhir, k.judul AS kitab,
         s.id AS setoran_id, s.status, s.telat, s.dikirim, s.durasi_ms, s.rekaman_id
  FROM orang o
  LEFT JOIN penugasan p ON p.orang_id = o.id AND p.pekan = ?
  LEFT JOIN halaman h ON h.id = p.halaman_id LEFT JOIN kitab k ON k.id = h.kitab_id
  LEFT JOIN setoran s ON s.penugasan_id = p.id
  WHERE o.aktif = 1 AND o.peran LIKE '%peserta%' ORDER BY o.nama`
const labelHalaman = (r) => (r.cetak_awal == null ? null : r.cetak_awal === r.cetak_akhir ? `hlm. ${r.cetak_awal}` : `hlm. ${r.cetak_awal}–${r.cetak_akhir}`)
export const statusSetor = (r) => (!r.penugasan_id ? 'belum-ditugaskan' : r.setoran_id ? r.status : 'belum-setor')

export async function rutePenugasan(request, env, p, orang) {
  const m = request.method
  const ustadz = adalah(orang, 'ustadz'), admin = adalah(orang, 'admin')

  // Papan pekan: ustadz (dengan rekaman) dan admin (status saja, tanpa jalan ke rekaman)
  if (p[0] === 'pekan' && m === 'GET') {
    if (!ustadz && !admin) return galat(403, 'Khusus ustadz atau admin')
    const tanggal = new URL(request.url).searchParams.get('pekan') ?? pekanIni()
    if (!TANGGAL.test(tanggal)) return galat(400, 'pekan harus YYYY-MM-DD')
    const pekan = kamisPekan(tanggal)
    const { results } = await env.UTAMA.prepare(SQL_PAPAN).bind(pekan).all()
    return json({
      pekan, batas_bawaan: batasBawaan(pekan),
      peserta: results.map((r) => ({
        orang_id: r.orang_id, nama: r.nama, zona: r.zona, penugasan_id: r.penugasan_id, halaman_id: r.halaman_id, halaman: labelHalaman(r), kitab: r.kitab,
        batas: r.batas, status: statusSetor(r), telat: !!r.telat, dikirim: r.dikirim, durasi_ms: r.durasi_ms,
        ...(ustadz ? { setoran_id: r.setoran_id, rekaman_id: r.rekaman_id } : {}),
      })),
    })
  }

  // Ustadz menetapkan halaman untuk banyak peserta sekaligus
  if (p[0] === 'penugasan' && p.length === 1 && m === 'PUT') {
    if (!ustadz) return galat(403, 'Khusus ustadz')
    const b = await bacaJson(request)
    if (!Array.isArray(b?.penugasan) || !b.penugasan.length || b.penugasan.length > 50) return galat(400, 'penugasan berisi 1–50 baris')
    const pekan = kamisPekan(b.pekan && TANGGAL.test(b.pekan) ? b.pekan : pekanIni())
    const hasil = []
    for (const t of b.penugasan) {
      const pes = await env.UTAMA.prepare("SELECT id FROM orang WHERE id = ? AND aktif = 1 AND peran LIKE '%peserta%'").bind(t.orang_id).first()
      const hal = await env.UTAMA.prepare("SELECT id FROM halaman WHERE id = ? AND status = 'siap'").bind(t.halaman_id).first()
      if (!pes || !hal) return galat(404, 'Peserta atau halaman (berstatus siap) tidak ditemukan')
      const batas = t.batas ? new Date(t.batas).toISOString() : batasBawaan(pekan)
      const ada = await env.UTAMA.prepare('SELECT p.id, p.halaman_id, s.id AS setoran FROM penugasan p LEFT JOIN setoran s ON s.penugasan_id = p.id WHERE p.pekan = ? AND p.orang_id = ?').bind(pekan, pes.id).first()
      if (ada?.setoran && ada.halaman_id !== hal.id) return galat(409, 'Peserta ini sudah menyetor; halamannya tidak bisa diganti')
      if (ada) {
        await env.UTAMA.prepare('UPDATE penugasan SET halaman_id = ?, batas = ? WHERE id = ?').bind(hal.id, batas, ada.id).run()
        if (ada.halaman_id !== hal.id) await env.UTAMA.prepare('DELETE FROM cek_bacaan WHERE penugasan_id = ?').bind(ada.id).run() // tanda ragu milik halaman lama
        hasil.push({ orang_id: pes.id, id: ada.id, baru: false })
      }
      else {
        const id = idAcak('t')
        await env.UTAMA.prepare('INSERT INTO penugasan (id, pekan, orang_id, halaman_id, batas, ditetapkan_oleh) VALUES (?, ?, ?, ?, ?, ?)').bind(id, pekan, pes.id, hal.id, batas, orang.id).run()
        await pesanPenugasan(env, id)
        hasil.push({ orang_id: pes.id, id, baru: true })
      }
    }
    return json({ pekan, penugasan: hasil })
  }
  if (p[0] === 'penugasan' && p.length === 2 && m === 'DELETE') {
    if (!ustadz) return galat(403, 'Khusus ustadz')
    const ada = await env.UTAMA.prepare('SELECT p.id, s.id AS setoran FROM penugasan p LEFT JOIN setoran s ON s.penugasan_id = p.id WHERE p.id = ?').bind(p[1]).first()
    if (!ada) return galat(404, 'Penugasan tidak ada')
    if (ada.setoran) return galat(409, 'Sudah ada setoran; penugasan tidak bisa dihapus')
    await env.UTAMA.batch([
      env.UTAMA.prepare('DELETE FROM cek_bacaan WHERE penugasan_id = ?').bind(p[1]),
      env.UTAMA.prepare('DELETE FROM penugasan WHERE id = ?').bind(p[1]),
    ])
    return json({ dihapus: p[1] })
  }

  // Penugasan milik sendiri
  if (p[0] === 'saya' && p[1] === 'penugasan' && m === 'GET') {
    const { results } = await env.UTAMA.prepare(`
      SELECT p.id, p.pekan, p.halaman_id, p.batas, h.cetak_awal, h.cetak_akhir, k.judul AS kitab, s.id AS setoran_id, s.status, s.telat, s.dikirim, s.durasi_ms
      FROM penugasan p JOIN halaman h ON h.id = p.halaman_id JOIN kitab k ON k.id = h.kitab_id LEFT JOIN setoran s ON s.penugasan_id = p.id
      WHERE p.orang_id = ? ORDER BY p.pekan DESC LIMIT 8`).bind(orang.id).all()
    return json(results.map((r) => ({ id: r.id, pekan: r.pekan, halaman_id: r.halaman_id, halaman: labelHalaman(r), kitab: r.kitab, batas: r.batas, setoran_id: r.setoran_id, status: statusSetor({ penugasan_id: r.id, setoran_id: r.setoran_id, status: r.status }), telat: !!r.telat, dikirim: r.dikirim, durasi_ms: r.durasi_ms })))
  }

  // Setoran
  if (p[0] === 'setoran' && p.length === 1 && m === 'POST') {
    const b = await bacaJson(request)
    const t = b?.penugasan_id && await env.UTAMA.prepare('SELECT * FROM penugasan WHERE id = ?').bind(b.penugasan_id).first()
    if (!t || t.orang_id !== orang.id) return galat(404, 'Penugasan tidak ada') // bukan milik sendiri = tidak tampak
    const rek = await env.UTAMA.prepare('SELECT * FROM rekaman WHERE id = ?').bind(String(b.rekaman_id ?? '')).first()
    if (!rek || rek.pemilik !== orang.id || rek.jenis !== 'setoran') return galat(404, 'Rekaman tidak ada')
    if (rek.status !== 'utuh') return galat(409, 'Rekaman belum utuh di server')
    const dipakai = await env.UTAMA.prepare('SELECT 1 FROM setoran WHERE rekaman_id = ?').bind(rek.id).first()
    if (dipakai) return galat(409, 'Rekaman ini sudah dipakai')
    const durasi = (JSON.parse(rek.bagian ?? '[]')).reduce((n, x) => n + (x.durasiMs ?? 0), 0) || null
    const telat = Date.now() > Date.parse(t.batas) ? 1 : 0
    const sesudahHarakat = (await pernahBuka(env, orang.id, t.halaman_id)) ? 1 : 0
    const ada = await env.UTAMA.prepare('SELECT * FROM setoran WHERE penugasan_id = ?').bind(t.id).first()
    if (ada) {
      if (ada.status !== 'sudah-setor') return galat(409, 'Ustadz sudah mulai mengoreksi; setoran tidak bisa diganti')
      await env.UTAMA.prepare("UPDATE setoran SET rekaman_id = ?, durasi_ms = ?, dikirim = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), telat = ?, sesudah_harakat = ?, diganti = diganti + 1 WHERE id = ?").bind(rek.id, durasi, telat, sesudahHarakat, ada.id).run()
      await env.UTAMA.prepare("UPDATE cek_bacaan SET meleset = '[]', selesai = NULL WHERE penugasan_id = ?").bind(t.id).run() // tanda meleset milik rekaman lama
      await hapusAudio(env, ada.rekaman_id)
      await env.UTAMA.prepare('DELETE FROM rekaman WHERE id = ?').bind(ada.rekaman_id).run()
      return json({ id: ada.id, telat: !!telat, diganti: true })
    }
    const id = idAcak('s')
    await env.UTAMA.prepare('INSERT INTO setoran (id, penugasan_id, rekaman_id, durasi_ms, telat, sesudah_harakat) VALUES (?, ?, ?, ?, ?, ?)').bind(id, t.id, rek.id, durasi, telat, sesudahHarakat).run()
    return json({ id, telat: !!telat, diganti: false }, 201)
  }
  // Antrean setoran untuk ustadz
  if (p[0] === 'setoran' && p.length === 1 && m === 'GET') {
    if (!ustadz) return galat(403, 'Khusus ustadz')
    const { results } = await env.UTAMA.prepare(`
      SELECT s.id, s.status, s.telat, s.dikirim, s.durasi_ms, s.rekaman_id, o.id AS orang_id, o.nama, h.cetak_awal, h.cetak_akhir, k.judul AS kitab, p.halaman_id, p.pekan, ko.id AS koreksi_id
      FROM setoran s JOIN penugasan p ON p.id = s.penugasan_id JOIN orang o ON o.id = p.orang_id JOIN halaman h ON h.id = p.halaman_id JOIN kitab k ON k.id = h.kitab_id LEFT JOIN koreksi ko ON ko.setoran_id = s.id
      WHERE (s.status IN ('sudah-setor', 'sedang-dikoreksi') OR (?1 = 1 AND s.status IN ('sudah-dikoreksi', 'sudah-dibuka'))) ORDER BY s.dikirim DESC`).bind(new URL(request.url).searchParams.get('semua') ? 1 : 0).all()
    return json(results.map((r) => ({ id: r.id, koreksi_id: r.koreksi_id, status: r.status, telat: !!r.telat, dikirim: r.dikirim, durasi_ms: r.durasi_ms, rekaman_id: r.rekaman_id, orang_id: r.orang_id, nama: r.nama, halaman: labelHalaman(r), halaman_id: r.halaman_id, kitab: r.kitab, pekan: r.pekan })))
  }
  return null
}
