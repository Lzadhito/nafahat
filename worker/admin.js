// Pengelolaan orang oleh admin (layar Admin > Peserta). Admin tidak mendapat jalur apa pun ke rekaman.
import { bentukOrang, PERAN } from './auth.js'
import { bacaJson, galat, idAcak, json, sekarang, sha256, tokenAcak, zonaSah } from './util.js'

// Ustadz bukan murid: 'peserta' dan 'ustadz' tidak boleh bersamaan. Admin boleh juga murid.
const periksaPeran = (peran) => Array.isArray(peran) && peran.length > 0 && peran.every((x) => PERAN.includes(x)) && new Set(peran).size === peran.length
  && !(peran.includes('peserta') && peran.includes('ustadz'))

async function tautanBaru(env, orangId) {
  await cabut(env, orangId)
  const token = tokenAcak()
  await env.UTAMA.prepare('INSERT INTO tautan (sha256, orang_id) VALUES (?, ?)').bind(await sha256(token), orangId).run()
  return token
}
/** Cabut semua tautan, sesi, dan kode orang itu: seketika tidak berlaku. */
async function cabut(env, orangId) {
  await env.UTAMA.batch([
    env.UTAMA.prepare('UPDATE tautan SET dicabut = ? WHERE orang_id = ? AND dicabut IS NULL').bind(sekarang(), orangId),
    env.UTAMA.prepare('DELETE FROM sesi WHERE orang_id = ?').bind(orangId),
    env.UTAMA.prepare('DELETE FROM kode_masuk WHERE orang_id = ?').bind(orangId),
  ])
}
async function adminLain(env, kecualiId) {
  const { results } = await env.UTAMA.prepare("SELECT id, peran FROM orang WHERE aktif = 1 AND id != ?").bind(kecualiId).all()
  return results.some((r) => r.peran.split(',').includes('admin'))
}

/** Email huruf kecil, null bila kosong, false bila tidak sah. */
const bersihEmail = (v) => {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : ''
  if (!e) return null
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 200 ? e : false
}

export async function ruteAdmin(request, env, p, orang) {
  if (p[0] !== 'admin' || p[1] !== 'orang') return null
  if (!orang.peran.includes('admin')) return galat(403, 'Khusus admin')
  const m = request.method

  if (p.length === 2 && m === 'GET') {
    const { results } = await env.UTAMA.prepare(`SELECT o.*, (SELECT COUNT(*) FROM tautan t WHERE t.orang_id = o.id AND t.dicabut IS NULL) AS tautan_aktif, (SELECT COUNT(*) FROM sesi s WHERE s.orang_id = o.id) AS jumlah_sesi FROM orang o ORDER BY o.dibuat, o.nama`).all()
    return json(results.map((r) => ({ ...bentukOrang(r), aktif: !!r.aktif, tautan_aktif: r.tautan_aktif > 0, jumlah_sesi: r.jumlah_sesi })))
  }
  if (p.length === 2 && m === 'POST') {
    const b = await bacaJson(request)
    const nama = typeof b?.nama === 'string' ? b.nama.trim() : ''
    if (!nama || nama.length > 80) return galat(400, 'Nama wajib diisi')
    if (!periksaPeran(b.peran)) return galat(400, 'Peran tidak sah')
    const zona = b.zona ?? 'Asia/Jakarta'
    if (!zonaSah(zona)) return galat(400, 'Zona waktu tidak dikenal')
    const email = bersihEmail(b.email)
    if (email === false) return galat(400, 'Email tidak sah')
    if (email && await env.UTAMA.prepare('SELECT 1 FROM orang WHERE email = ?').bind(email).first()) return galat(409, 'Email itu sudah dipakai orang lain')
    const id = idAcak('o')
    await env.UTAMA.prepare('INSERT INTO orang (id, nama, peran, zona, wa, email) VALUES (?, ?, ?, ?, ?, ?)').bind(id, nama, b.peran.join(','), zona, b.wa ? String(b.wa).replace(/[^\d]/g, '') : null, email).run()
    return json({ id, tautan: await tautanBaru(env, id) }, 201)
  }
  const id = p[2]
  const o = id && await env.UTAMA.prepare('SELECT * FROM orang WHERE id = ?').bind(id).first()
  if (!o) return galat(404, 'Orang tidak ada')

  if (p.length === 3 && m === 'PATCH') {
    const b = await bacaJson(request)
    if (!b) return galat(400, 'Isi tidak sah')
    const nama = b.nama === undefined ? o.nama : typeof b.nama === 'string' ? b.nama.trim() : ''
    if (b.nama !== undefined && (!nama || nama.length > 80)) return galat(400, 'Nama wajib diisi, paling panjang 80 huruf')
    const peran = b.peran ?? o.peran.split(',')
    if (b.peran !== undefined && !periksaPeran(peran)) return galat(400, 'Peran tidak sah')
    const zona = b.zona ?? o.zona
    if (!zonaSah(zona)) return galat(400, 'Zona waktu tidak dikenal')
    const email = b.email === undefined ? o.email : bersihEmail(b.email)
    if (email === false) return galat(400, 'Email tidak sah')
    if (email && email !== o.email && await env.UTAMA.prepare('SELECT 1 FROM orang WHERE email = ? AND id != ?').bind(email, id).first()) return galat(409, 'Email itu sudah dipakai orang lain')
    const aktif = b.aktif === undefined ? o.aktif : b.aktif ? 1 : 0
    if ((!peran.includes('admin') || !aktif) && o.peran.includes('admin') && !(await adminLain(env, id))) return galat(409, 'Harus tetap ada satu admin aktif')
    await env.UTAMA.prepare('UPDATE orang SET nama = ?, peran = ?, zona = ?, wa = ?, email = ?, aktif = ? WHERE id = ?')
      .bind(nama, peran.join(','), zona, b.wa === undefined ? o.wa : b.wa ? String(b.wa).replace(/[^\d]/g, '') : null, email, aktif, id).run()
    if (!aktif) await cabut(env, id)
    return json({ id })
  }
  if (p[3] === 'tautan' && m === 'POST') return json({ tautan: await tautanBaru(env, id) })
  if (p[3] === 'tautan' && m === 'DELETE') { await cabut(env, id); return json({ dicabut: id }) }
  return null
}
