// Hari belajar dari ketiga tab, untuk istiqamah di kepala layar, dan status sambungan ke aplikasi Istiqamah.
import { tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { bacaJson, galat, json } from './util.js'

const JENIS = ['sirah', 'tafsir']
const MAKS_HARI = 400

async function ringkasanBelajar(env, orang) {
  const mulai = tambahHari(tanggalLokal(Date.now(), orang.zona), -MAKS_HARI)
  const [arab, hari, sirah, tafsir, o] = await env.UTAMA.batch([
    env.UTAMA.prepare('SELECT DISTINCT tanggal FROM mufradat_riwayat WHERE orang_id = ? AND tanggal >= ?').bind(orang.id, mulai),
    env.UTAMA.prepare('SELECT DISTINCT tanggal FROM hari_belajar WHERE orang_id = ? AND tanggal >= ?').bind(orang.id, mulai),
    env.UTAMA.prepare('SELECT waktu FROM sirah_surat WHERE orang_id = ? AND waktu >= ?').bind(orang.id, mulai),
    env.UTAMA.prepare('SELECT waktu FROM tilawah_surat WHERE orang_id = ? AND waktu >= ?').bind(orang.id, mulai),
    env.UTAMA.prepare('SELECT istiqamah_sinkron FROM orang WHERE id = ?').bind(orang.id),
  ])
  const tanggal = new Set([
    ...[...arab.results, ...hari.results].map((r) => r.tanggal),
    ...[...sirah.results, ...tafsir.results].map((r) => tanggalLokal(r.waktu, orang.zona)),
  ])
  const sinkron = o.results[0]?.istiqamah_sinkron
  return { hari: [...tanggal].sort(), sinkron: sinkron ? tanggalLokal(sinkron, orang.zona) : null }
}

export async function ruteBelajar(request, env, p, orang) {
  if (p[0] !== 'belajar' || p.length > 1) return null
  if (request.method === 'GET') return json(await ringkasanBelajar(env, orang))
  if (request.method === 'POST') {
    const b = await bacaJson(request)
    const besok = tambahHari(tanggalLokal(Date.now(), orang.zona), 1) // jam perangkat bisa sedikit lebih maju
    const sah = (x) => Array.isArray(x) && JENIS.includes(x[0]) && /^\d{4}-\d{2}-\d{2}$/.test(x[1]) && !Number.isNaN(Date.parse(x[1])) && x[1] <= besok
    if (!Array.isArray(b?.hari) || !b.hari.length || b.hari.length > MAKS_HARI * JENIS.length || !b.hari.every(sah)) return galat(400, 'Isian tidak sah')
    await env.UTAMA.prepare("INSERT OR IGNORE INTO hari_belajar (orang_id, jenis, tanggal) SELECT ?, value->>0, value->>1 FROM json_each(?)").bind(orang.id, JSON.stringify(b.hari)).run()
    return json(await ringkasanBelajar(env, orang))
  }
  return null
}
