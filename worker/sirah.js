// Sirah: kemajuan membaca surat per orang. Isi suratnya ikut di aplikasi (data/sirah), bukan dari server.
import HIJRAH from '../data/sirah/hijrah.json' with { type: 'json' }
import { bacaJson, galat, json, sekarang } from './util.js'

const SURAT = new Set(HIJRAH.surat.map((s) => s.id))

const selesai = async (env, orang) => {
  const { results } = await env.UTAMA.prepare('SELECT surat FROM sirah_surat WHERE orang_id = ?').bind(orang.id).all()
  return { selesai: results.map((r) => r.surat) }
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
