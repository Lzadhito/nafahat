// Belajar mufradat: data surah (cache), profil, progres per kata, XP harian, istiqamah.
// Isi kata terbuka juga tanpa akun; progres hanya milik pemiliknya.
import { ATURAN_MUFRADAT, istiqamah, jadwalSesudah, lulusPenempatan, xpUntuk } from '../src/lib/mufradat/jadwal.js'
import { AL_FATIHAH, bersihSalat, cariBagian } from '../src/lib/mufradat/jalur.js'
import { soalPahamiAda } from '../src/lib/mufradat/pahami.js'
import { ejaanMufradat } from '../src/lib/mufradat/kata.js'
import { tanggalLokal } from '../src/lib/waktu.js'
import { ambilSurah, TanpaKunci, SumberGagal } from './sumberQuran.js'
import { kartuKata, kataBonus, miripSesi } from './kartuKata.js'
import { tempelUrai } from './urai.js'
import { bacaJson, galat, json } from './util.js'

export const KUNCI_SAH = /^[A-Za-z0-9_-]{8,64}$/
export const LOKASI_SAH = /^\d{1,3}:\d{1,3}:\d{1,3}$/

export const PELAJARAN_SAH = /^s\d{1,3}a\d{1,3}-\d{1,3}~\d{1,4}$/

const lokasiAda = (l) => { const s = Number(l.split(':')[0]); return LOKASI_SAH.test(l) && s >= 1 && s <= 114 }

// Ejaan disesuaikan saat dibaca, bukan saat disimpan, supaya surah yang sudah tersimpan ikut benar.
const untukLayar = (d) => ({ ...d, ayat: d.ayat.map((ay) => ({ ...ay, kata: ay.kata.map((k) => ({ ...k, ar: ejaanMufradat(k.ar) })) })) })

async function dataSurah(env, surah, b) {
  if (b === 'en') return dataSurahInggris(env, surah)
  const ada = await env.UTAMA.prepare('SELECT data FROM mufradat_surah WHERE surah = ?').bind(surah).first()
  if (ada) return untukLayar(JSON.parse(ada.data))
  const d = await ambilSurah(env, surah)
  await env.UTAMA.prepare('INSERT OR REPLACE INTO mufradat_surah (surah, data) VALUES (?, ?)').bind(surah, JSON.stringify(d)).run()
  return untukLayar(d)
}

/** Data surah berbahasa Inggris. Tiap kata tetap membawa arti Indonesianya (`asal`), karena kunci progres memakainya. */
async function dataSurahInggris(env, surah) {
  const ada = await env.UTAMA.prepare("SELECT data FROM mufradat_surah_bahasa WHERE surah = ? AND bahasa = 'en'").bind(surah).first()
  if (ada) return untukLayar(JSON.parse(ada.data))
  const [indonesia, d] = await Promise.all([dataSurah(env, surah, 'id'), ambilSurah(env, surah, fetch, 'en')])
  const asal = new Map(indonesia.ayat.flatMap((ay) => ay.kata.map((k) => [`${ay.a}:${k.p}`, k.arti])))
  const isi = { ...d, ayat: d.ayat.map((ay) => ({ ...ay, kata: ay.kata.map((k) => ({ ...k, asal: asal.get(`${ay.a}:${k.p}`) })) })) }
  await env.UTAMA.prepare("INSERT OR REPLACE INTO mufradat_surah_bahasa (surah, bahasa, data) VALUES (?, 'en', ?)").bind(surah, JSON.stringify(isi)).run()
  return untukLayar(isi)
}

/** Pemuat data surah untuk satu permintaan: surah yang sama hanya dibaca sekali. */
function pemuat(env, b) {
  const ada = new Map()
  return (n) => { if (!ada.has(n)) ada.set(n, dataSurah(env, n, b)); return ada.get(n) }
}

function galatSumber(e) {
  if (e instanceof TanpaKunci) return galat(503, 'Data kata belum tersedia: kunci Quran Foundation belum dipasang di server.')
  console.error(e)
  const rinci = e instanceof SumberGagal ? [e.langkah, e.status && `HTTP ${e.status}`, e.kode].filter(Boolean).join(' ') : e?.name ?? 'Error'
  return galat(502, 'Sumber data kata sedang tidak bisa dihubungi. Coba lagi nanti. [{rinci}]', { rinci })
}

export const simpanSalat = (env, orang, surah) => env.UTAMA.prepare('INSERT OR REPLACE INTO mufradat_salat (orang_id, surah) VALUES (?, ?)').bind(orang.id, JSON.stringify(surah))

export async function ringkasanMufradat(env, orang, waktu = Date.now()) {
  const hariIni = tanggalLokal(waktu, orang.zona)
  const profil = await env.UTAMA.prepare('SELECT target, dengar, pilihan FROM mufradat_profil WHERE orang_id = ?').bind(orang.id).first()
  const salat = await env.UTAMA.prepare('SELECT surah FROM mufradat_salat WHERE orang_id = ?').bind(orang.id).first()
  const { results: kata } = await env.UTAMA.prepare('SELECT kunci, lokasi, tingkat, jatuh_tempo, terakhir FROM mufradat_kata WHERE orang_id = ?').bind(orang.id).all()
  const { results: hari } = await env.UTAMA.prepare('SELECT tanggal, SUM(xp) AS xp FROM mufradat_riwayat WHERE orang_id = ? GROUP BY tanggal ORDER BY tanggal DESC LIMIT 400').bind(orang.id).all()
  const { results: pel } = await env.UTAMA.prepare("SELECT DISTINCT pelajaran FROM mufradat_riwayat WHERE orang_id = ? AND jenis = 'pelajaran'").bind(orang.id).all()
  const { results: tuntas } = await env.UTAMA.prepare('SELECT bagian FROM mufradat_bagian WHERE orang_id = ?').bind(orang.id).all()
  const { results: pahami } = await env.UTAMA.prepare('SELECT soal, tingkat, jatuh_tempo FROM mufradat_pahami WHERE orang_id = ?').bind(orang.id).all()
  const tes = await env.UTAMA.prepare("SELECT benar, jumlah, waktu FROM mufradat_riwayat WHERE orang_id = ? AND jenis = 'penempatan' ORDER BY waktu DESC LIMIT 1").bind(orang.id).first()
  return {
    hari_ini: hariIni,
    profil: profil ? { target: profil.target, dengar: !!profil.dengar, pilihan: profil.pilihan, target_xp: ATURAN_MUFRADAT.target[profil.target] } : null,
    salat: salat ? JSON.parse(salat.surah) : null,
    xp_hari_ini: hari.find((h) => h.tanggal === hariIni)?.xp ?? 0,
    istiqamah: istiqamah(hari.map((h) => h.tanggal), hariIni),
    kata: Object.fromEntries(kata.map((k) => [k.kunci, { t: k.tingkat, j: k.jatuh_tempo, l: k.lokasi, w: k.terakhir }])),
    selesai: pel.map((p) => p.pelajaran),
    tuntas: tuntas.map((t) => t.bagian),
    pahami: Object.fromEntries(pahami.map((x) => [x.soal, { t: x.tingkat, j: x.jatuh_tempo }])),
    penempatan: tes ? { benar: tes.benar, jumlah: tes.jumlah, waktu: tes.waktu } : null,
  }
}

/**
 * Catat satu pelajaran/murajaah/tes penempatan selesai. Idempoten menurut `kunci`.
 * Tes penempatan hanya untuk Al-Fatihah: bila lulus, kata yang diuji masuk jadwal murajaah dan Al-Fatihah tuntas;
 * bila tidak, hanya skornya yang dicatat (kata dipelajari lewat pelajaran biasa).
 */
async function catatSelesai(env, orang, b) {
  if (!b || !KUNCI_SAH.test(b.kunci ?? '') || !['pelajaran', 'murajaah', 'penempatan'].includes(b.jenis) || !Array.isArray(b.kata) || b.kata.length > 60) return { galat: 'Isian tidak sah' }
  if (b.jenis === 'pelajaran' && !PELAJARAN_SAH.test(b.pelajaran ?? '')) return { galat: 'Pelajaran tidak sah' }
  if (b.jenis === 'penempatan' && b.kata.length > ATURAN_MUFRADAT.penempatan.soal) return { galat: 'Isian tidak sah' }
  const pahami = (Array.isArray(b.pahami) ? b.pahami.slice(0, 60) : []).filter((x) => soalPahamiAda(x?.id) && typeof x.benar === 'boolean')
  let kata = b.kata.filter((k) => typeof k?.kunci === 'string' && k.kunci.length <= 200 && LOKASI_SAH.test(k.lokasi ?? '') && typeof k.benar === 'boolean')
  let bagianTuntas = b.bagian_tuntas
  let skor = kata // yang dihitung sebagai skor riwayat
  if (b.jenis === 'penempatan') {
    kata = kata.filter((k) => k.lokasi.startsWith('1:'))
    const lulus = lulusPenempatan(kata)
    bagianTuntas = lulus ? AL_FATIHAH.id : null
    skor = kata
    if (!lulus) kata = []
  }
  if (await env.UTAMA.prepare('SELECT 1 FROM mufradat_riwayat WHERE kunci = ?').bind(b.kunci).first()) return { ulang: true }
  // Kiriman tertunda (luring) memakai waktu aslinya, maks. 7 hari ke belakang dan tidak di masa depan.
  const kini = Date.now()
  let waktu = Date.parse(b.waktu)
  if (!Number.isFinite(waktu) || waktu > kini || waktu < kini - 7 * 86400000) waktu = kini
  const iso = new Date(waktu).toISOString()
  const tanggal = tanggalLokal(waktu, orang.zona)
  const adaSalah = kata.some((k) => !k.benar)
  const stmt = [env.UTAMA.prepare('INSERT INTO mufradat_riwayat (kunci, orang_id, waktu, tanggal, jenis, pelajaran, xp, benar, jumlah) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(b.kunci, orang.id, iso, tanggal, b.jenis, b.jenis === 'pelajaran' ? b.pelajaran : null, xpUntuk(b.jenis, adaSalah), skor.filter((k) => k.benar).length, skor.length)]
  for (const k of kata) {
    const lama = await env.UTAMA.prepare('SELECT tingkat, jatuh_tempo, terakhir FROM mufradat_kata WHERE orang_id = ? AND kunci = ?').bind(orang.id, k.kunci).first()
    if (lama && lama.terakhir > iso) continue // jawaban lama yang terlambat tidak menimpa yang lebih baru
    const { t, j } = jadwalSesudah(lama && { t: lama.tingkat, j: lama.jatuh_tempo }, k.benar, tanggal)
    stmt.push(env.UTAMA.prepare('INSERT INTO mufradat_kata (orang_id, kunci, lokasi, tingkat, jatuh_tempo, terakhir) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (orang_id, kunci) DO UPDATE SET tingkat = excluded.tingkat, jatuh_tempo = excluded.jatuh_tempo, terakhir = excluded.terakhir')
      .bind(orang.id, k.kunci, k.lokasi, t, j, iso))
  }
  // Soal makna "Pahami Surah": pengulangan berjarak dengan jadwal yang sama seperti kata.
  for (const x of pahami) {
    const lama = await env.UTAMA.prepare('SELECT tingkat, jatuh_tempo, terakhir FROM mufradat_pahami WHERE orang_id = ? AND soal = ?').bind(orang.id, x.id).first()
    if (lama && lama.terakhir > iso) continue
    const { t, j } = jadwalSesudah(lama && { t: lama.tingkat, j: lama.jatuh_tempo }, x.benar, tanggal)
    stmt.push(env.UTAMA.prepare('INSERT INTO mufradat_pahami (orang_id, soal, tingkat, jatuh_tempo, terakhir) VALUES (?, ?, ?, ?, ?) ON CONFLICT (orang_id, soal) DO UPDATE SET tingkat = excluded.tingkat, jatuh_tempo = excluded.jatuh_tempo, terakhir = excluded.terakhir')
      .bind(orang.id, x.id, t, j, iso))
  }
  if (bagianTuntas && cariBagian(bagianTuntas)) stmt.push(env.UTAMA.prepare('INSERT OR IGNORE INTO mufradat_bagian (orang_id, bagian, tuntas) VALUES (?, ?, ?)').bind(orang.id, bagianTuntas, iso))
  await env.UTAMA.batch(stmt)
  return { ok: true }
}

const bahasaArti = (request) => (new URL(request.url).searchParams.get('b') === 'en' ? 'en' : 'id')

/** Isi kata (surah, Kartu Kata, kata mirip, kata seakar): tidak menyentuh data siapa pun, jadi terbuka tanpa masuk. */
export async function ruteIsiMufradat(request, env, p) {
  if (p[0] !== 'mufradat') return null
  const m = request.method, bhs = bahasaArti(request)
  if (p[1] === 'surah' && m === 'GET') {
    const n = Number(p[2])
    if (!Number.isInteger(n) || n < 1 || n > 114) return galat(400, 'Nomor surah tidak sah')
    try {
      const r = json(tempelUrai(await dataSurah(env, n, bhs), bhs))
      r.headers.set('cache-control', 'private, max-age=86400')
      return r
    } catch (e) {
      return galatSumber(e)
    }
  }
  // Kartu Kata: akar dan sampai 3 contoh di ayat lain.
  if (p[1] === 'kartu' && m === 'GET') {
    const lokasi = p[2] ?? ''
    if (!lokasiAda(lokasi)) return galat(400, 'Lokasi kata tidak sah')
    try {
      const k = await kartuKata(pemuat(env, bhs), lokasi, bhs)
      if (!k) return galat(404, 'Kata tidak ditemukan')
      const r = json(k)
      if (!k.kurang) r.headers.set('cache-control', 'private, max-age=86400')
      return r
    } catch (e) { return galatSumber(e) }
  }
  // Pasangan kata mirip untuk soal di satu sesi: ?kata=surah:ayat:kata,…
  if (p[1] === 'mirip' && m === 'GET') {
    const lokasi = (new URL(request.url).searchParams.get('kata') ?? '').split(',')
    if (lokasi.length > 30 || !lokasi.every(lokasiAda)) return galat(400, 'Lokasi kata tidak sah')
    return json({ pasangan: miripSesi(lokasi) })
  }
  // Kata seakar baru untuk yang belajar tanpa akun: kata yang sudah dikenalnya ikut dikirim, karena tidak ada di server.
  if (p[1] === 'bonus' && m === 'POST') {
    const b = await bacaJson(request)
    const sah = (x, maks) => Array.isArray(x) && x.length <= maks
    if (!sah(b?.kata, 8) || !b.kata.every((l) => typeof l === 'string' && lokasiAda(l)) || !sah(b.dikenal, 20000)) return galat(400, 'Lokasi kata tidak sah')
    const dikenal = b.dikenal.filter((k) => typeof k?.kunci === 'string' && LOKASI_SAH.test(k.lokasi ?? ''))
    try { return json({ bonus: await kataBonus(pemuat(env, bhs), b.kata, dikenal, bhs) }) } catch (e) { return galatSumber(e) }
  }
  return null
}

export async function ruteMufradat(request, env, p, orang) {
  if (p[0] !== 'mufradat') return null
  const m = request.method, bhs = bahasaArti(request)
  // Kata seakar baru untuk satu pelajaran: ?kata=surah:ayat:kata,…
  if (p[1] === 'bonus' && m === 'GET') {
    const lokasi = (new URL(request.url).searchParams.get('kata') ?? '').split(',')
    if (lokasi.length > 8 || !lokasi.every(lokasiAda)) return galat(400, 'Lokasi kata tidak sah')
    const { results } = await env.UTAMA.prepare('SELECT kunci, lokasi FROM mufradat_kata WHERE orang_id = ?').bind(orang.id).all()
    try { return json({ bonus: await kataBonus(pemuat(env, bhs), lokasi, results, bhs) }) } catch (e) { return galatSumber(e) }
  }
  if (p[1] === 'saya' && m === 'GET') return json(await ringkasanMufradat(env, orang))
  if (p[1] === 'profil' && m === 'PUT') {
    const b = await bacaJson(request)
    if (!b || !(b.target in ATURAN_MUFRADAT.target)) return galat(400, 'Target tidak sah')
    if (b.pilihan != null && !cariBagian(b.pilihan)) return galat(400, 'Bagian tidak sah')
    await env.UTAMA.prepare('INSERT INTO mufradat_profil (orang_id, target, dengar, pilihan) VALUES (?, ?, ?, ?) ON CONFLICT (orang_id) DO UPDATE SET target = excluded.target, dengar = excluded.dengar, pilihan = excluded.pilihan')
      .bind(orang.id, b.target, b.dengar ? 1 : 0, b.pilihan ?? null).run()
    return json(await ringkasanMufradat(env, orang))
  }
  if (p[1] === 'salat' && m === 'PUT') {
    const surah = bersihSalat((await bacaJson(request))?.surah)
    if (!surah) return galat(400, 'Surah tidak sah')
    await simpanSalat(env, orang, surah).run()
    return json(await ringkasanMufradat(env, orang))
  }
  if (p[1] === 'selesai' && m === 'POST') {
    const b = await bacaJson(request)
    const daftar = Array.isArray(b?.daftar) ? b.daftar.slice(0, 30) : [b]
    const hasil = []
    for (const x of daftar) {
      const r = await catatSelesai(env, orang, x)
      if (r.galat && !Array.isArray(b?.daftar)) return galat(400, r.galat)
      hasil.push({ kunci: x?.kunci, ...r })
    }
    return json({ hasil, ringkasan: await ringkasanMufradat(env, orang) })
  }
  return null
}
