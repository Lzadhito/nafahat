// Hari belajar untuk Istiqamah (aplikasi habit): tanggal ada pelajaran mufradat dan tanggal ada surat sirah yang selesai (termasuk dibaca ulang).
// Pemanggil masuk di Istiqamah, bukan di sini. Tokennya diperiksa ke Supabase Istiqamah, lalu email Google-nya dicocokkan dengan orang.email.
import { tambahHari, tanggalLokal } from '../src/lib/waktu.js'
import { galat, json, sekarang } from './util.js'

// Nilai publik: sama dengan yang ikut di aplikasi Istiqamah. Bisa diganti lewat env dengan nama yang sama.
const URL_BAWAAN = 'https://mpisiqsvlxicfmwvffop.supabase.co'
const KUNCI_BAWAAN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1waXNpcXN2bHhpY2Ztd3ZmZm9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzgyNzA5MTMsImV4cCI6MjA5Mzg0NjkxM30.iTwbWiInb7Rz1c9IBur3qioLQYyFIQ5nOvbT43SDQPI'

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization', 'access-control-allow-methods': 'GET, OPTIONS' }
const denganCors = (res) => { for (const [k, v] of Object.entries(CORS)) res.headers.set(k, v); return res }

/** Email Google yang terverifikasi (huruf kecil) milik pemegang token Istiqamah, atau null. Melempar bila Istiqamah tidak bisa dihubungi. */
export async function emailIstiqamah(env, otorisasi, ambil = fetch) {
  if (!otorisasi?.startsWith('Bearer ')) return null
  const res = await ambil(`${env.ISTIQAMAH_SUPABASE_URL || URL_BAWAAN}/auth/v1/user`, { headers: { apikey: env.ISTIQAMAH_SUPABASE_ANON_KEY || KUNCI_BAWAAN, authorization: otorisasi } })
  if (res.status === 401 || res.status === 403) return null
  if (!res.ok) throw new Error(`Istiqamah: HTTP ${res.status}`)
  const google = (await res.json()).identities?.find((i) => i.provider === 'google')?.identity_data
  return google?.email_verified === true && typeof google.email === 'string' ? google.email.toLowerCase() : null
}

const tanggalSah = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t ?? '') && !Number.isNaN(Date.parse(`${t}T00:00:00Z`))

/** { arabic, sirah }: daftar tanggal lokal orang itu sejak `sejak`; tanpa `sejak`, seluruh riwayatnya (untuk pindahan pertama ke Istiqamah). Kosong bila emailnya belum punya akun di sini. */
export async function hariBelajar(env, email, sejak) {
  const o = await env.UTAMA.prepare('SELECT id, zona FROM orang WHERE email = ? AND aktif = 1').bind(email).first()
  if (!o) return { arabic: [], sirah: [] }
  // Istiqamah mengambil hari belajar orang ini: aplikasinya sudah tersambung.
  await env.UTAMA.prepare('UPDATE orang SET istiqamah_sinkron = ? WHERE id = ?').bind(sekarang(), o.id).run()
  const mulai = tanggalSah(sejak) ? sejak : '0001-01-01'
  const [kata, surat, ulang] = await env.UTAMA.batch([
    env.UTAMA.prepare("SELECT DISTINCT tanggal FROM mufradat_riwayat WHERE orang_id = ? AND tanggal >= ? AND jenis IN ('pelajaran', 'murajaah') ORDER BY tanggal").bind(o.id, mulai),
    // `waktu` instan UTC: ambil sehari lebih awal, lalu saring menurut tanggal lokal.
    env.UTAMA.prepare('SELECT waktu FROM sirah_surat WHERE orang_id = ? AND waktu >= ? ORDER BY waktu').bind(o.id, tambahHari(mulai, -1)),
    env.UTAMA.prepare("SELECT tanggal FROM hari_belajar WHERE orang_id = ? AND jenis = 'sirah' AND tanggal >= ?").bind(o.id, mulai),
  ])
  const sirah = new Set([...surat.results.map((r) => tanggalLokal(r.waktu, o.zona)), ...ulang.results.map((r) => r.tanggal)].filter((t) => t >= mulai))
  return { arabic: kata.results.map((r) => r.tanggal), sirah: [...sirah].sort() }
}

/** GET /api/istiqamah?since=YYYY-MM-DD. Null bila bukan rute ini. */
export async function ruteIstiqamah(request, env, p) {
  if (p[0] !== 'istiqamah' || p.length > 1) return null
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (request.method !== 'GET') return denganCors(galat(405, 'Tidak ada'))
  let email
  try { email = await emailIstiqamah(env, request.headers.get('authorization')) } catch (e) { console.error(e); return denganCors(galat(502, 'Istiqamah tidak bisa dihubungi.')) }
  if (!email) return denganCors(galat(401, 'Perlu masuk'))
  return denganCors(json(await hariBelajar(env, email, new URL(request.url).searchParams.get('since'))))
}
