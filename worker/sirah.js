// Sirah: kemajuan membaca surat per orang. Isi suratnya ikut di aplikasi (data/sirah), bukan dari server.
import MOMEN from '../data/quest/momen.json' with { type: 'json' }
import KERANGKA from '../data/sirah/perjalanan.json' with { type: 'json' }
import { bacaJson, galat, json, sekarang } from './util.js'

// Id surat selalu <id perjalanan>-<nomor urut>.
export const SURAT = new Set(KERANGKA.bagian.flatMap((b) => b.perjalanan).flatMap((p) => (p.surat ?? []).map((_, i) => `${p.id}-${i + 1}`)))

const selesai = async (env, orang) => {
  const { results } = await env.UTAMA.prepare('SELECT surat, waktu FROM sirah_surat WHERE orang_id = ? ORDER BY waktu, rowid').bind(orang.id).all()
  const ulang = await env.UTAMA.prepare('SELECT surat, tingkat, jatuh_tempo, terakhir FROM sirah_ulang WHERE orang_id = ?').bind(orang.id).all()
  const o = await env.UTAMA.prepare('SELECT progres_versi FROM orang WHERE id = ?').bind(orang.id).first()
  return {
    selesai: results.map((r) => r.surat),
    waktu: Object.fromEntries(results.map((r) => [r.surat, r.waktu])),
    ulang: Object.fromEntries(ulang.results.map((r) => [r.surat, { t: r.tingkat, j: r.jatuh_tempo, w: r.terakhir }])),
    versi: o.progres_versi,
  }
}

const MOMEN_SAH = new Set(MOMEN.momen.map((m) => `m-${m.id}`))

/** Id yang boleh disimpan sebagai selesai: surat perjalanan, atau momen "Sehari bersama sirah" ("m-<id surat>"). */
export const SELESAI_SAH = (s) => SURAT.has(s) || MOMEN_SAH.has(s)

/** Jawaban "Ingat lagi" yang sah: { surat, t, j, w }. */
export const ulangSah = (x) => SURAT.has(x?.surat) && Number.isInteger(x.t) && x.t >= 1 && x.t <= 4 &&
  typeof x.j === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.j) && !Number.isNaN(Date.parse(x.j)) && !Number.isNaN(Date.parse(x.w))

export async function ruteSirah(request, env, p, orang) {
  if (p[0] !== 'sirah' || p.length > 1) return null
  if (request.method === 'GET') return json(await selesai(env, orang))
  if (request.method === 'POST') {
    const b = await bacaJson(request)
    const daftar = Array.isArray(b?.selesai) ? [...new Set(b.selesai)] : []
    const ulang = Array.isArray(b?.ulang) ? b.ulang.slice(0, SURAT.size) : []
    if (!(daftar.length || ulang.length) || !daftar.every(SELESAI_SAH) || !ulang.every(ulangSah)) return galat(400, 'Surat tidak dikenal')
    const waktu = sekarang()
    await env.UTAMA.batch([
      ...daftar.map((s) => env.UTAMA.prepare('INSERT OR IGNORE INTO sirah_surat (orang_id, surat, waktu) VALUES (?, ?, ?)').bind(orang.id, s, waktu)),
      // Jawaban yang lebih lama (dari perangkat yang lama luring) tidak menimpa yang lebih baru.
      ...ulang.map((x) => {
        const w = new Date(Math.min(Date.parse(x.w), Date.parse(waktu))).toISOString()
        return env.UTAMA.prepare('INSERT INTO sirah_ulang (orang_id, surat, tingkat, jatuh_tempo, terakhir) VALUES (?, ?, ?, ?, ?) ON CONFLICT (orang_id, surat) DO UPDATE SET tingkat = excluded.tingkat, jatuh_tempo = excluded.jatuh_tempo, terakhir = excluded.terakhir WHERE excluded.terakhir > sirah_ulang.terakhir').bind(orang.id, x.surat, x.t, x.j, w)
      }),
    ])
    return json(await selesai(env, orang))
  }
  return null
}
