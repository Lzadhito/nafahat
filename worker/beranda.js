// Beranda: satu tindakan terpenting saat ini per peran (rencana bagian 6). Urutan = prioritas.
import { adalah } from './izin.js'
import { sesiUntuk } from './latihan.js'
import { json } from './util.js'

/** Pengumpul tindakan; tiap fase menambah pengumpulnya. Masing-masing mengembalikan array {jenis, judul, teks, isi?, tautan}; {nama} di `teks` diisi dari `isi` di perangkat, sesudah diterjemahkan. */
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
  return [{ jenis: 'setor', judul: 'Setor bacaan', teks: 'Halaman {hlm} menunggu bacaanmu.', isi: { hlm: t.cetak_awal === t.cetak_akhir ? t.cetak_awal : `${t.cetak_awal}–${t.cetak_akhir}` }, batas: t.batas, tautan: '/setor' }]
})

// Ustadz: setoran menunggu dikoreksi.
PENGUMPUL.push(async (env, orang) => {
  if (!adalah(orang, 'ustadz')) return []
  const n = (await env.UTAMA.prepare("SELECT COUNT(*) AS n FROM setoran WHERE status IN ('sudah-setor', 'sedang-dikoreksi')").first()).n
  return n ? [{ jenis: 'antrean', judul: 'Setoran menunggu', teks: '{n} setoran belum selesai dikoreksi.', isi: { n }, tautan: '/ustadz/antrean' }] : []
})

// Peserta: koreksi baru yang belum dibuka tampil paling atas.
PENGUMPUL.unshift(async (env, orang) => {
  if (!adalah(orang, 'peserta')) return []
  const { results } = await env.UTAMA.prepare(`SELECT k.id FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id
    WHERE p.orang_id = ? AND k.status = 'terkirim' AND k.dibuka IS NULL ORDER BY k.dikirim`).bind(orang.id).all()
  return results.map((r) => ({ jenis: 'koreksi', judul: 'Koreksi baru', teks: 'Ustadz sudah mengoreksi bacaanmu. Buka dan dengarkan penjelasannya.', tautan: `/koreksi/${r.id}` }))
})

// Ustadz: bentuk benar usulan peserta menunggu persetujuan, dan harakat isian admin.
PENGUMPUL.push(async (env, orang) => {
  if (!adalah(orang, 'ustadz')) return []
  const a = (await env.UTAMA.prepare("SELECT COUNT(*) AS n FROM kartu WHERE dihapus = 0 AND bentuk_status = 'menunggu'").first()).n
  const b = (await env.UTAMA.prepare("SELECT COUNT(*) AS n FROM kata WHERE berharakat IS NOT NULL AND disetujui = 0 AND asal = 'admin'").first()).n
  const hasil = []
  if (a) hasil.push({ jenis: 'persetujuan', judul: 'Bentuk benar menunggu', teks: '{n} bentuk benar dari peserta menunggu persetujuanmu.', isi: { n: a }, tautan: '/ustadz/antrean' })
  if (b) hasil.push({ jenis: 'persetujuan-matn', judul: 'Harakat matn menunggu', teks: '{n} kata berharakat isian admin menunggu persetujuan.', isi: { n: b }, tautan: '/admin/matn' })
  return hasil
})

// Peserta: latihan harian bila ada kartu jatuh tempo/baru dan kuota hari ini belum habis.
PENGUMPUL.push(async (env, orang) => {
  if (!adalah(orang, 'peserta')) return []
  const s = await sesiUntuk(env, orang)
  return s.kartu.length ? [{ jenis: 'latihan', judul: 'Latihan harian', teks: '{n} kartu, sekitar {menit} menit.', isi: { n: s.kartu.length, menit: Math.max(1, Math.round(s.kartu.length / 2)) }, tautan: '/latihan' }] : []
})
