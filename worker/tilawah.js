// Tilawah: surat tafsir yang sudah dibuka per orang. Isi suratnya berkas statis (public/tilawah), bukan dari sini.
import { idSah } from '../src/lib/tilawah/isi.js'
import { bacaJson, galat, json, sekarang } from './util.js'

const dibuka = async (env, orang) => {
  const { results } = await env.UTAMA.prepare('SELECT surat FROM tilawah_surat WHERE orang_id = ? ORDER BY waktu, rowid').bind(orang.id).all()
  const o = await env.UTAMA.prepare('SELECT progres_versi FROM orang WHERE id = ?').bind(orang.id).first()
  return { versi: o.progres_versi, buka: results.map((r) => r.surat) }
}

export async function ruteTilawah(request, env, p, orang) {
  if (p[0] !== 'tilawah' || p.length > 1) return null
  if (request.method === 'GET') return json(await dibuka(env, orang))
  if (request.method === 'POST') {
    const b = await bacaJson(request)
    const daftar = Array.isArray(b?.buka) ? [...new Set(b.buka)] : []
    if (!daftar.length || !daftar.every(idSah)) return galat(400, 'Surat tidak dikenal')
    // Satu pernyataan untuk semua id: perangkat yang lama luring bisa mengirim ratusan sekaligus.
    await env.UTAMA.prepare('INSERT OR IGNORE INTO tilawah_surat (orang_id, surat, waktu) SELECT ?, value, ? FROM json_each(?) ORDER BY key').bind(orang.id, sekarang(), JSON.stringify(daftar)).run()
    return json(await dibuka(env, orang))
  }
  return null
}
