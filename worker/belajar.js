// Hari belajar dari ketiga tab, untuk istiqamah di kepala layar, dan status sambungan ke aplikasi Istiqamah.
import { tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { bacaJson, galat, json } from './util.js'

const JENIS = ['sirah', 'tafsir']
const MAKS_HARI = 400

/**
 * Tanggal belajar sejak `mulai` untuk beberapa orang sekaligus ({id, zona}), masing-masing menurut zonanya: bahasa Arab,
 * Sirah, dan Tafsir. Selalu empat pernyataan berapa pun orangnya (D1 gratis: 50 per permintaan).
 */
export async function hariSejak(env, orang, mulai) {
  const ids = JSON.stringify(orang.map((o) => o.id))
  const ambil = (kolom, tabel, saring) => env.UTAMA.prepare(`SELECT DISTINCT orang_id, ${kolom} AS x FROM ${tabel} WHERE orang_id IN (SELECT value FROM json_each(?)) AND ${saring} >= ?`).bind(ids, mulai)
  const [arab, hari, sirah, tafsir] = await env.UTAMA.batch([
    ambil('tanggal', 'mufradat_riwayat', 'tanggal'), ambil('tanggal', 'hari_belajar', 'tanggal'),
    ambil('waktu', 'sirah_surat', 'waktu'), ambil('waktu', 'tilawah_surat', 'waktu'),
  ])
  const per = new Map(orang.map((o) => [o.id, { zona: o.zona, tanggal: new Set() }]))
  for (const r of [...arab.results, ...hari.results]) per.get(r.orang_id).tanggal.add(r.x)
  for (const r of [...sirah.results, ...tafsir.results]) { const o = per.get(r.orang_id); o.tanggal.add(tanggalLokal(r.x, o.zona)) }
  return new Map([...per].map(([id, o]) => [id, [...o.tanggal].sort()]))
}

async function ringkasanBelajar(env, orang) {
  const mulai = tambahHari(tanggalLokal(Date.now(), orang.zona), -MAKS_HARI)
  const [hari, o] = await Promise.all([
    hariSejak(env, [orang], mulai).then((m) => m.get(orang.id)),
    env.UTAMA.prepare('SELECT istiqamah_sinkron FROM orang WHERE id = ?').bind(orang.id).first(),
  ])
  const sinkron = o?.istiqamah_sinkron
  return { hari, sinkron: sinkron ? tanggalLokal(sinkron, orang.zona) : null }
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
