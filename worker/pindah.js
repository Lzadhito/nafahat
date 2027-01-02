// Pindahan progres belajar tanpa akun ke akun: POST /api/pindah { mufradat, sirah, tilawah, ganti }.
// Akun yang masih kosong langsung diisi. Akun yang sudah berisi dijawab 409 beserta pratinjaunya, dan baru diganti
// bila orangnya memilih progres perangkat (ganti: true). Tabel kelas lama tidak disentuh.
import { ATURAN_MUFRADAT } from '../src/lib/mufradat/jadwal.js'
import { bersihSalat, cariBagian } from '../src/lib/mufradat/jalur.js'
import { soalPahamiAda } from '../src/lib/mufradat/pahami.js'
import { pratinjau } from '../src/lib/tamu.js'
import { idSah } from '../src/lib/tilawah/isi.js'
import { tanggalLokal } from '../src/lib/waktu.js'
import { KUNCI_SAH, LOKASI_SAH, PELAJARAN_SAH, ringkasanMufradat, simpanSalat } from './mufradat.js'
import { SELESAI_SAH, ulangSah } from './sirah.js'
import { bacaJson, galat, json, sekarang } from './util.js'

const POTONG = 2000 // baris per pernyataan: satu nilai D1 dibatasi 2 MB, dan paket gratis 50 pernyataan per permintaan
const MAKS = 20000 // baris per tabel

const tanggalSah = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !Number.isNaN(Date.parse(x))
const bulat = (x, min, maks) => Number.isInteger(x) && x >= min && x <= maks
const objek = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {})

/** Baris siap simpan dari kiriman perangkat. Baris yang tidak sah dilewati. */
function bersihkan(b, zona) {
  const kini = Date.now()
  const iso = (w) => { const n = Date.parse(w); return new Date(Number.isFinite(n) && n < kini ? n : kini).toISOString() }
  const m = objek(b.mufradat), jadwalSah = (v) => bulat(v?.t, 1, 4) && tanggalSah(v.j)
  const p = m.profil
  const surat = (daftar, waktu, sah) => [...new Set(Array.isArray(daftar) ? daftar : [])].filter(sah).map((k) => ({ k, w: iso(waktu?.[k]) }))
  return {
    profil: p && Object.hasOwn(ATURAN_MUFRADAT.target, p.target) ? { target: p.target, dengar: p.dengar ? 1 : 0, pilihan: cariBagian(p.pilihan)?.id ?? null } : null,
    salat: bersihSalat(m.salat),
    kata: Object.entries(objek(m.kata)).filter(([k, v]) => k.length <= 200 && jadwalSah(v) && LOKASI_SAH.test(v.l ?? '')).slice(0, MAKS).map(([k, v]) => ({ k, l: v.l, t: v.t, j: v.j, w: iso(v.w) })),
    riwayat: (Array.isArray(m.riwayat) ? m.riwayat : []).filter((r) => KUNCI_SAH.test(r?.kunci ?? '') && (r.jenis === 'pelajaran' ? PELAJARAN_SAH.test(r.pelajaran ?? '') : ['murajaah', 'penempatan'].includes(r.jenis)) && bulat(r.xp, 0, 15) && bulat(r.benar, 0, 60) && bulat(r.jumlah, 0, 60))
      .slice(-MAKS).map((r) => { const w = iso(r.waktu); return { k: r.kunci, w, d: tanggalLokal(w, zona), j: r.jenis, p: r.jenis === 'pelajaran' ? r.pelajaran : null, x: r.xp, b: r.benar, n: r.jumlah } }),
    tuntas: Object.entries(objek(m.tuntas)).filter(([id]) => cariBagian(id)).map(([k, w]) => ({ k, w: iso(w) })),
    pahami: Object.entries(objek(m.pahami)).filter(([id, v]) => soalPahamiAda(id) && jadwalSah(v)).map(([k, v]) => ({ k, t: v.t, j: v.j, w: iso(v.w) })),
    sirah: surat(b.sirah?.selesai, b.sirah?.waktu, SELESAI_SAH),
    ulang: Object.entries(objek(b.sirah?.ulang)).map(([surat, v]) => ({ ...objek(v), surat })).filter(ulangSah).map((x) => ({ k: x.surat, t: x.t, j: x.j, w: iso(x.w) })),
    tilawah: surat(b.tilawah?.buka, b.tilawah?.waktu, idSah),
  }
}

const SISIP = {
  kata: "INSERT OR REPLACE INTO mufradat_kata (orang_id, kunci, lokasi, tingkat, jatuh_tempo, terakhir) SELECT ?, value->>'k', value->>'l', value->>'t', value->>'j', value->>'w' FROM json_each(?)",
  riwayat: "INSERT OR IGNORE INTO mufradat_riwayat (kunci, orang_id, waktu, tanggal, jenis, pelajaran, xp, benar, jumlah) SELECT value->>'k', ?, value->>'w', value->>'d', value->>'j', value->>'p', value->>'x', value->>'b', value->>'n' FROM json_each(?)",
  tuntas: "INSERT OR IGNORE INTO mufradat_bagian (orang_id, bagian, tuntas) SELECT ?, value->>'k', value->>'w' FROM json_each(?)",
  pahami: "INSERT OR REPLACE INTO mufradat_pahami (orang_id, soal, tingkat, jatuh_tempo, terakhir) SELECT ?, value->>'k', value->>'t', value->>'j', value->>'w' FROM json_each(?)",
  sirah: "INSERT OR IGNORE INTO sirah_surat (orang_id, surat, waktu) SELECT ?, value->>'k', value->>'w' FROM json_each(?) ORDER BY key",
  ulang: "INSERT OR REPLACE INTO sirah_ulang (orang_id, surat, tingkat, jatuh_tempo, terakhir) SELECT ?, value->>'k', value->>'t', value->>'j', value->>'w' FROM json_each(?)",
  tilawah: "INSERT OR IGNORE INTO tilawah_surat (orang_id, surat, waktu) SELECT ?, value->>'k', value->>'w' FROM json_each(?) ORDER BY key",
}
const TABEL = ['mufradat_kata', 'mufradat_riwayat', 'mufradat_bagian', 'mufradat_pahami', 'sirah_surat', 'sirah_ulang', 'tilawah_surat', 'hari_belajar']

/** Progres akun yang akan dibandingkan dengan progres perangkat. */
async function progresAkun(env, orang) {
  const [r, ...tabel] = await Promise.all([
    ringkasanMufradat(env, orang),
    ...['SELECT kunci AS k, waktu FROM mufradat_riwayat WHERE orang_id = ?', 'SELECT surat AS k, waktu FROM sirah_surat WHERE orang_id = ?', 'SELECT surat AS k, waktu FROM tilawah_surat WHERE orang_id = ?']
      .map((sql) => env.UTAMA.prepare(sql).bind(orang.id).all().then((x) => x.results)),
  ])
  const [riwayat, sirah, tilawah] = tabel.map((x) => new Set(x.map((y) => y.k)))
  const terakhir = tabel.flat().map((x) => x.waktu).sort().at(-1)
  return { berisi: tabel.flat().length > 0, profil: r.profil, salat: r.salat, riwayat, sirah, tilawah, pratinjau: pratinjau({ ringkasan: r, sirah: [...sirah], tafsir: [...tilawah], terakhir }) }
}

export async function rutePindah(request, env, p, orang) {
  if (p[0] !== 'pindah' || p.length > 1 || request.method !== 'POST') return null
  const b = await bacaJson(request)
  if (!b || typeof b !== 'object') return galat(400, 'Isian tidak sah')
  const baru = bersihkan(b, orang.zona)
  const akun = await progresAkun(env, orang)
  const tulisProfil = () => env.UTAMA.prepare('INSERT INTO mufradat_profil (orang_id, target, dengar, pilihan) VALUES (?, ?, ?, ?) ON CONFLICT (orang_id) DO UPDATE SET target = excluded.target, dengar = excluded.dengar, pilihan = excluded.pilihan')
    .bind(orang.id, baru.profil.target, baru.profil.dengar, baru.profil.pilihan)
  // Perangkat baru memilih target saja, belum belajar: tidak ada yang perlu ditanyakan.
  if (!baru.riwayat.length && !baru.sirah.length && !baru.tilawah.length) {
    if (baru.profil && !akun.profil && !akun.berisi) await tulisProfil().run()
    if (baru.salat && !akun.salat && !akun.berisi) await simpanSalat(env, orang, baru.salat).run()
    return json({ ok: true })
  }
  // Semuanya sudah ada di akun, misalnya jawaban pindahan sebelumnya tidak sampai ke perangkat.
  if (['riwayat', 'sirah', 'tilawah'].every((n) => baru[n].every((x) => akun[n].has(x.k)))) return json({ ok: true })
  if (akun.berisi && b.ganti !== true) return json({ akun: akun.pratinjau }, 409)
  const stmt = TABEL.map((n) => env.UTAMA.prepare(`DELETE FROM ${n} WHERE orang_id = ?`).bind(orang.id))
  if (baru.profil) stmt.push(tulisProfil())
  if (baru.salat) stmt.push(simpanSalat(env, orang, baru.salat))
  for (const [n, sql] of Object.entries(SISIP)) {
    for (let i = 0; i < baru[n].length; i += POTONG) stmt.push(env.UTAMA.prepare(sql).bind(orang.id, JSON.stringify(baru[n].slice(i, i + POTONG))))
  }
  stmt.push(env.UTAMA.prepare('UPDATE orang SET progres_versi = ? WHERE id = ?').bind(sekarang(), orang.id))
  await env.UTAMA.batch(stmt) // satu transaksi: progres lama hanya hilang bila yang baru tersimpan
  return json({ ok: true })
}
