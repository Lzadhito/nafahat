// Cek sendiri pada setoran: satu-satunya jalan peserta melihat harakat di luar kartunya.
// Aturan: hanya penugasan miliknya, dan hanya SESUDAH setorannya terkirim. Harakat yang diberikan hanya yang
// sudah boleh dipakai (dari mushaf atau disetujui ustadz); kata lain tetap gundul.
import { PENGUMPUL } from './beranda.js'
import { adalah } from './izin.js'
import { bacaJson, galat, json, sekarang } from './util.js'

const urai = (c) => ({ ragu: JSON.parse(c?.ragu ?? '[]'), meleset: JSON.parse(c?.meleset ?? '[]'), dibuka: c?.dibuka ?? null, selesai: c?.selesai ?? null })
export const ambilCek = async (env, penugasanId) => urai(await env.UTAMA.prepare('SELECT * FROM cek_bacaan WHERE penugasan_id = ?').bind(penugasanId).first())

/** Pernahkah orang ini membuka harakat halaman ini (di penugasan mana pun)? */
export const pernahBuka = async (env, orangId, halamanId) => !!(await env.UTAMA.prepare(`SELECT 1 FROM cek_bacaan c JOIN penugasan p ON p.id = c.penugasan_id
  WHERE p.orang_id = ? AND p.halaman_id = ? AND c.dibuka IS NOT NULL LIMIT 1`).bind(orangId, halamanId).first())

const BOLEH_TAMPIL = 'berharakat IS NOT NULL AND disetujui = 1'

export async function ruteCek(request, env, p, orang) {
  if (p[0] !== 'penugasan' || p[2] !== 'cek') return null
  const m = request.method
  const t = await env.UTAMA.prepare(`SELECT p.id, p.orang_id, p.halaman_id, s.id AS setoran_id, s.status, s.rekaman_id, r.bagian, r.audio_dihapus
    FROM penugasan p LEFT JOIN setoran s ON s.penugasan_id = p.id LEFT JOIN rekaman r ON r.id = s.rekaman_id WHERE p.id = ?`).bind(p[1]).first()
  if (!t || t.orang_id !== orang.id) return galat(404, 'Penugasan tidak ada')
  const cek = await ambilCek(env, t.id)
  const terbuka = !!t.setoran_id && !!cek.dibuka

  if (p.length === 3 && m === 'GET') {
    const { n } = await env.UTAMA.prepare(`SELECT COUNT(*) AS n FROM kata WHERE halaman_id = ? AND ${BOLEH_TAMPIL}`).bind(t.halaman_id).first()
    return json({ ...cek, bisa_dicek: n > 0 })
  }
  if (p[3] === 'buka' && m === 'POST') {
    if (!t.setoran_id) return galat(409, 'Kirim bacaanmu dulu; harakat terbuka sesudahnya')
    if (!cek.dibuka) {
      cek.dibuka = sekarang()
      await env.UTAMA.prepare('INSERT INTO cek_bacaan (penugasan_id, dibuka) VALUES (?1, ?2) ON CONFLICT (penugasan_id) DO UPDATE SET dibuka = COALESCE(dibuka, ?2)').bind(t.id, cek.dibuka).run()
    }
    const { results } = await env.UTAMA.prepare(`SELECT id, berharakat FROM kata WHERE halaman_id = ? AND ${BOLEH_TAMPIL}`).bind(t.halaman_id).all()
    const ada = !t.audio_dihapus
    return json({
      ...cek, halaman_id: t.halaman_id, terkunci: !['sudah-setor', 'sedang-dikoreksi'].includes(t.status),
      harakat: Object.fromEntries(results.map((k) => [k.id, k.berharakat])),
      rekaman: { id: t.rekaman_id, ada, bagian: ada ? JSON.parse(t.bagian ?? '[]').map((b) => ({ durasiMs: b.durasiMs })) : [] },
    })
  }
  if ((p[3] === 'ragu' || p[3] === 'meleset') && m === 'PUT') {
    if (p[3] === 'ragu' && cek.dibuka) return galat(409, 'Harakat sudah dibuka; tanda ragu tidak bisa diubah')
    if (p[3] === 'meleset' && !terbuka) return galat(409, 'Buka harakatnya dulu')
    if (p[3] === 'meleset' && !['sudah-setor', 'sedang-dikoreksi'].includes(t.status)) return galat(409, 'Koreksi ustadz sudah terkirim')
    const b = await bacaJson(request)
    if (!Array.isArray(b?.kata_ids) || b.kata_ids.length > 1000 || !b.kata_ids.every(Number.isInteger)) return galat(400, 'kata_ids berisi id kata')
    const { results } = await env.UTAMA.prepare('SELECT id FROM kata WHERE halaman_id = ? ORDER BY urut').bind(t.halaman_id).all()
    const minta = new Set(b.kata_ids)
    const ids = results.map((k) => k.id).filter((id) => minta.has(id))
    if (ids.length !== minta.size) return galat(404, 'Kata tidak ada di halaman ini')
    await env.UTAMA.prepare(`INSERT INTO cek_bacaan (penugasan_id, ${p[3]}) VALUES (?1, ?2) ON CONFLICT (penugasan_id) DO UPDATE SET ${p[3]} = ?2`).bind(t.id, JSON.stringify(ids)).run()
    return json({ [p[3]]: ids })
  }
  if (p[3] === 'selesai' && m === 'POST') {
    if (!terbuka) return galat(409, 'Buka harakatnya dulu')
    await env.UTAMA.prepare('UPDATE cek_bacaan SET selesai = COALESCE(selesai, ?) WHERE penugasan_id = ?').bind(sekarang(), t.id).run()
    return json({ selesai: true })
  }
  return galat(404, 'Tidak ada')
}

// Beranda peserta: setoran terakhir sudah terkirim tetapi belum dicek sendiri.
PENGUMPUL.push(async (env, orang) => {
  if (!adalah(orang, 'peserta')) return []
  const t = await env.UTAMA.prepare(`SELECT p.id, p.halaman_id, s.status, c.selesai FROM penugasan p LEFT JOIN setoran s ON s.penugasan_id = p.id LEFT JOIN cek_bacaan c ON c.penugasan_id = p.id
    WHERE p.orang_id = ? ORDER BY p.pekan DESC LIMIT 1`).bind(orang.id).first()
  if (!t || t.selesai || !['sudah-setor', 'sedang-dikoreksi'].includes(t.status)) return []
  if (!(await env.UTAMA.prepare(`SELECT 1 FROM kata WHERE halaman_id = ? AND ${BOLEH_TAMPIL} LIMIT 1`).bind(t.halaman_id).first())) return []
  return [{ jenis: 'cek', judul: 'Cek bacaanmu', teks: 'Dengarkan rekamanmu dan cocokkan dengan harakatnya, sambil menunggu ustadz.', tautan: '/setor' }]
})
