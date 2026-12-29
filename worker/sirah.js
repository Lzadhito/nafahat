// Sirah: kemajuan membaca surat per orang. Isi suratnya ikut di aplikasi (data/sirah), bukan dari server.
import KERANGKA from '../data/sirah/perjalanan.json' with { type: 'json' }
import { bacaJson, galat, json, sekarang } from './util.js'

// Id surat selalu <id perjalanan>-<nomor urut>.
export const SURAT = new Set(KERANGKA.bagian.flatMap((b) => b.perjalanan).flatMap((p) => (p.surat ?? []).map((_, i) => `${p.id}-${i + 1}`)))

const selesai = async (env, orang) => {
  const { results } = await env.UTAMA.prepare('SELECT surat FROM sirah_surat WHERE orang_id = ? ORDER BY waktu, rowid').bind(orang.id).all()
  const o = await env.UTAMA.prepare('SELECT progres_versi FROM orang WHERE id = ?').bind(orang.id).first()
  return { selesai: results.map((r) => r.surat), versi: o.progres_versi }
}

export async function ruteSirah(request, env, p, orang) {
  if (p[0] !== 'sirah' || p.length > 1) return null
  if (request.method === 'GET') return json(await selesai(env, orang))
  if (request.method === 'POST') {
    const b = await bacaJson(request)
    const daftar = Array.isArray(b?.selesai) ? [...new Set(b.selesai)] : []
    if (!daftar.length || !daftar.every((s) => SURAT.has(s))) return galat(400, 'Surat tidak dikenal')
    const waktu = sekarang()
    await env.UTAMA.batch(daftar.map((s) => env.UTAMA.prepare('INSERT OR IGNORE INTO sirah_surat (orang_id, surat, waktu) VALUES (?, ?, ?)').bind(orang.id, s, waktu)))
    return json(await selesai(env, orang))
  }
  return null
}
