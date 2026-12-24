// Akses pribadi (F1): tautan rahasia -> sesi per perangkat, kode masuk sekali pakai, pencabutan.
import { akunDariTokenGoogle } from './google.js'
import { bacaJson, galat, idAcak, json, kodeAcak, sekarang, sha256, tokenAcak } from './util.js'

export const PERAN = ['peserta', 'ustadz', 'admin']
const BATAS_GAGAL = 10
const JENDELA_MS = 10 * 60 * 1000
const KODE_BERLAKU_MS = 10 * 60 * 1000

export const bentukOrang = (r) => ({ id: r.id, nama: r.nama, peran: r.peran.split(','), zona: r.zona, jam_ingat: r.jam_ingat, ingat_aktif: !!r.ingat_aktif, wa: r.wa ?? null, email: r.email ?? null })

/** Siapa pemanggil, dari header Authorization: Bearer <sesi>. Null bila tidak sah. */
export async function siapa(request, env) {
  const m = (request.headers.get('authorization') ?? '').match(/^Bearer\s+(\S+)$/)
  if (!m) return null
  const sidik = await sha256(m[1])
  const r = await env.UTAMA.prepare('SELECT o.*, s.terakhir AS sesi_terakhir FROM sesi s JOIN orang o ON o.id = s.orang_id WHERE s.sha256 = ? AND o.aktif = 1').bind(sidik).first()
  if (!r) return null
  if (Date.now() - Date.parse(r.sesi_terakhir) > 3600_000) await env.UTAMA.prepare('UPDATE sesi SET terakhir = ? WHERE sha256 = ?').bind(sekarang(), sidik).run()
  return { ...bentukOrang(r), sesi: sidik }
}

async function terkunci(env, kunci) {
  const r = await env.UTAMA.prepare('SELECT n, sejak FROM percobaan_gagal WHERE kunci = ?').bind(kunci).first()
  return !!r && r.n >= BATAS_GAGAL && Date.now() - Date.parse(r.sejak) < JENDELA_MS
}
async function catatGagal(env, kunci) {
  const r = await env.UTAMA.prepare('SELECT n, sejak FROM percobaan_gagal WHERE kunci = ?').bind(kunci).first()
  if (!r || Date.now() - Date.parse(r.sejak) >= JENDELA_MS) await env.UTAMA.prepare('INSERT OR REPLACE INTO percobaan_gagal (kunci, n, sejak) VALUES (?, 1, ?)').bind(kunci, sekarang()).run()
  else await env.UTAMA.prepare('UPDATE percobaan_gagal SET n = n + 1 WHERE kunci = ?').bind(kunci).run()
}

async function bukaSesi(env, orangId) {
  const token = tokenAcak()
  await env.UTAMA.prepare('INSERT INTO sesi (sha256, orang_id) VALUES (?, ?)').bind(await sha256(token), orangId).run()
  const o = await env.UTAMA.prepare('SELECT * FROM orang WHERE id = ?').bind(orangId).first()
  return json({ sesi: token, orang: bentukOrang(o) })
}

/**
 * Akun Google yang sudah diverifikasi -> sesi. Email baru otomatis terdaftar sebagai murid
 * (peran 'peserta' saja); peran lain hanya diberikan admin (atau admin awal saat pemasangan).
 */
export async function masukAkunGoogle(env, { email, nama }) {
  let o = await env.UTAMA.prepare('SELECT id, aktif FROM orang WHERE email = ?').bind(email).first()
  if (!o) {
    const namaAwal = (nama || email.split('@')[0]).slice(0, 80)
    // OR IGNORE: dua ketukan bersamaan dengan email sama tetap menghasilkan satu orang (indeks unik email).
    await env.UTAMA.prepare("INSERT OR IGNORE INTO orang (id, nama, peran, zona, email) VALUES (?, ?, 'peserta', 'Asia/Jakarta', ?)").bind(idAcak('o'), namaAwal, email).run()
    o = await env.UTAMA.prepare('SELECT id, aktif FROM orang WHERE email = ?').bind(email).first()
  }
  if (!o.aktif) return galat(403, 'Akun ini dinonaktifkan admin.')
  return bukaSesi(env, o.id)
}

/** Rute /api/masuk, /api/masuk-kode (tanpa sesi). Mengembalikan null bila bukan rute ini. */
export async function rutePublik(request, env, p) {
  if (p[0] === 'konfig' && request.method === 'GET') return json({ google_client_id: env.GOOGLE_CLIENT_ID || null })
  if (request.method !== 'POST' || !['masuk', 'masuk-kode', 'masuk-google'].includes(p[0])) return null
  const kunci = `${p[0]}:${request.headers.get('cf-connecting-ip') ?? 'lokal'}`
  if (await terkunci(env, kunci)) return galat(429, 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.')
  const body = await bacaJson(request)
  if (p[0] === 'masuk') {
    // Tautan pribadi hanya untuk lokal/uji. Begitu Google disiapkan (produksi), Google satu-satunya jalan masuk.
    if (env.GOOGLE_CLIENT_ID) return galat(410, 'Tautan pribadi tidak dipakai lagi. Masuk dengan Google.')
    const token = typeof body?.token === 'string' ? body.token.trim() : ''
    const t = token && await env.UTAMA.prepare('SELECT t.orang_id FROM tautan t JOIN orang o ON o.id = t.orang_id WHERE t.sha256 = ? AND t.dicabut IS NULL AND o.aktif = 1').bind(await sha256(token)).first()
    if (!t) { await catatGagal(env, kunci); return galat(401, 'Tautan tidak berlaku. Minta tautan baru kepada admin.') }
    return bukaSesi(env, t.orang_id)
  }
  if (p[0] === 'masuk-google') {
    if (!env.GOOGLE_CLIENT_ID) return galat(503, 'Masuk dengan Google belum disiapkan.')
    let akun = null
    try { akun = await akunDariTokenGoogle(body?.credential, env.GOOGLE_CLIENT_ID) } catch { return galat(502, 'Tidak bisa memeriksa akun Google. Coba lagi.') }
    if (!akun) { await catatGagal(env, kunci); return galat(401, 'Akun Google tidak sah. Coba lagi.') }
    return masukAkunGoogle(env, akun)
  }
  const kode = typeof body?.kode === 'string' ? body.kode.toUpperCase().replace(/[^A-Z0-9]/g, '') : ''
  const sidik = await sha256(kode)
  // Satu pernyataan: tandai dipakai hanya bila belum dipakai dan belum kedaluwarsa.
  const r = kode && await env.UTAMA.prepare('UPDATE kode_masuk SET dipakai = 1 WHERE sha256 = ? AND dipakai = 0 AND kedaluwarsa > ? RETURNING orang_id').bind(sidik, sekarang()).first()
  if (!r) { await catatGagal(env, kunci); return galat(401, 'Kode tidak berlaku atau sudah dipakai.') }
  const o = await env.UTAMA.prepare('SELECT aktif FROM orang WHERE id = ?').bind(r.orang_id).first()
  if (!o?.aktif) return galat(401, 'Kode tidak berlaku atau sudah dipakai.')
  return bukaSesi(env, r.orang_id)
}

/** Rute yang butuh sesi: saya, kode, keluar, pengaturan. */
export async function ruteSaya(request, env, p, orang) {
  const m = request.method
  if (p[0] === 'saya' && p.length === 1 && m === 'GET') return json(orang)
  if (p[0] === 'saya' && p[1] === 'pengaturan' && m === 'PATCH') {
    const b = await bacaJson(request)
    const jam = b?.jam_ingat, aktif = b?.ingat_aktif
    if (jam !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) return galat(400, 'Jam harus berbentuk HH:MM')
    if (jam !== undefined) await env.UTAMA.prepare('UPDATE orang SET jam_ingat = ? WHERE id = ?').bind(jam, orang.id).run()
    if (aktif !== undefined) await env.UTAMA.prepare('UPDATE orang SET ingat_aktif = ? WHERE id = ?').bind(aktif ? 1 : 0, orang.id).run()
    return json(bentukOrang(await env.UTAMA.prepare('SELECT * FROM orang WHERE id = ?').bind(orang.id).first()))
  }
  if (p[0] === 'kode' && m === 'POST') {
    const kode = kodeAcak()
    await env.UTAMA.prepare('DELETE FROM kode_masuk WHERE orang_id = ?').bind(orang.id).run()
    const kedaluwarsa = new Date(Date.now() + KODE_BERLAKU_MS).toISOString()
    await env.UTAMA.prepare('INSERT INTO kode_masuk (sha256, orang_id, kedaluwarsa) VALUES (?, ?, ?)').bind(await sha256(kode), orang.id, kedaluwarsa).run()
    return json({ kode: `${kode.slice(0, 4)}-${kode.slice(4)}`, kedaluwarsa })
  }
  if (p[0] === 'keluar' && m === 'POST') {
    await env.UTAMA.prepare('DELETE FROM sesi WHERE sha256 = ?').bind(orang.sesi).run()
    return json({ keluar: true })
  }
  return null
}
