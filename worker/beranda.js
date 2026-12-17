// Beranda: satu tindakan terpenting saat ini per peran (rencana bagian 6). Urutan = prioritas.
import { adalah } from './izin.js'
import { json } from './util.js'

/** Pengumpul tindakan; tiap fase menambah pengumpulnya. Masing-masing mengembalikan array {jenis, judul, teks, tautan}. */
export const PENGUMPUL = []

export async function ruteBeranda(request, env, p, orang) {
  if (p[0] !== 'beranda' || request.method !== 'GET') return null
  const semua = []
  for (const kumpul of PENGUMPUL) semua.push(...(await kumpul(env, orang)))
  return json({ tindakan: semua })
}

// Peserta: setor halaman pekan ini bila belum.
PENGUMPUL.push(async (env, orang) => {
  if (!adalah(orang, 'peserta')) return []
  const t = await env.UTAMA.prepare(`SELECT p.id, p.batas, h.cetak_awal, h.cetak_akhir FROM penugasan p JOIN halaman h ON h.id = p.halaman_id LEFT JOIN setoran s ON s.penugasan_id = p.id
    WHERE p.orang_id = ? AND s.id IS NULL ORDER BY p.pekan DESC LIMIT 1`).bind(orang.id).first()
  if (!t) return []
  return [{ jenis: 'setor', judul: 'Setor bacaan', teks: `Halaman ${t.cetak_awal === t.cetak_akhir ? t.cetak_awal : `${t.cetak_awal}–${t.cetak_akhir}`} menunggu bacaanmu.`, batas: t.batas, tautan: '/setor' }]
})

// Ustadz: setoran menunggu dikoreksi.
PENGUMPUL.push(async (env, orang) => {
  if (!adalah(orang, 'ustadz')) return []
  const n = (await env.UTAMA.prepare("SELECT COUNT(*) AS n FROM setoran WHERE status IN ('sudah-setor', 'sedang-dikoreksi')").first()).n
  return n ? [{ jenis: 'antrean', judul: 'Setoran menunggu', teks: `${n} setoran belum selesai dikoreksi.`, tautan: '/ustadz/antrean' }] : []
})
