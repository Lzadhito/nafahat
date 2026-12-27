// Perpustakaan matn (F2): kitab -> halaman -> nomor -> kata, dua lapis (gundul, berharakat).
// Lapis berharakat tidak pernah keluar ke peserta lewat API ini (peserta hanya melihatnya di
// kartu miliknya, dan di worker/cek.js sesudah setorannya terkirim).
import namaSurah from '../data/matn/nama-surah.json'
import jumlahAyat from '../data/quran/jumlah-ayat.json'
import tanzil from 'ar.tanzil.quran-simple.txt/content.json'
import { cocokkanKutipan } from '../src/lib/matn/cocokkan.js'
import { bacaRujukanTulis, hitungStatus, imporHalaman, tulisRujukan } from '../src/lib/matn/impor.js'
import { kunciKetat, nfc } from '../src/lib/matn/kunci.js'
import { buatMushaf } from '../src/lib/matn/mushaf.js'
import { adalah } from './izin.js'
import { bacaJson, galat, idAcak, json, sekarang, sha256 } from './util.js'

let mushafCache
const mushaf = () => (mushafCache ??= buatMushaf(tanzil, jumlahAyat.jumlahAyat))
const NAMA_SURAH_BALIK = Object.fromEntries(Object.entries(namaSurah).filter(([k]) => !k.startsWith('_')).map(([k, v]) => [v, k]))
const HARAKAT_ADA = /[\u064B-\u0652]/

const label = (h) => (h.cetak_awal === h.cetak_akhir ? `hlm. ${h.cetak_awal}` : `hlm. ${h.cetak_awal}–${h.cetak_akhir}`)
const istimewa = (o) => adalah(o, 'ustadz') || adalah(o, 'admin')

async function ambilTurath(buku, halamanWeb) {
  const url = `https://turath.io/book/${buku}?page=${halamanWeb}`
  const res = await fetch(url, { headers: { 'user-agent': 'nafahat/1.0' } })
  if (!res.ok) throw new Error(`turath.io menjawab ${res.status} untuk halaman ${halamanWeb}`)
  return res.text()
}

export async function ruteMatn(request, env, p, orang) {
  if (p[0] !== 'matn') return null
  const m = request.method
  const admin = adalah(orang, 'admin'), ustadz = adalah(orang, 'ustadz')

  // ---- Kitab
  if (p[1] === 'kitab' && p.length === 2 && m === 'GET') {
    const { results: kitab } = await env.UTAMA.prepare('SELECT * FROM kitab ORDER BY dibuat').all()
    const { results: hal } = await env.UTAMA.prepare('SELECT * FROM halaman ORDER BY urutan').all()
    return json(kitab.map((k) => ({
      ...k,
      halaman: hal.filter((h) => h.kitab_id === k.id && (istimewa(orang) || h.status === 'siap')).map((h) => ({ id: h.id, label: label(h), cetak_awal: h.cetak_awal, cetak_akhir: h.cetak_akhir, status: h.status })),
    })))
  }
  if (p[1] === 'kitab' && p.length === 2 && m === 'POST') {
    if (!admin) return galat(403, 'Khusus admin')
    const b = await bacaJson(request)
    if (!b?.judul?.trim()) return galat(400, 'Judul wajib diisi')
    if (b.turath_buku && !/^\d{1,8}$/.test(String(b.turath_buku))) return galat(400, 'Nomor buku turath tidak sah')
    const id = idAcak('k')
    await env.UTAMA.prepare('INSERT INTO kitab (id, judul, muhaqqiq, sumber, turath_buku) VALUES (?, ?, ?, ?, ?)')
      .bind(id, b.judul.trim(), b.muhaqqiq ?? null, b.sumber ?? (b.turath_buku ? 'turath.io' : null), b.turath_buku ? String(b.turath_buku) : null).run()
    return json({ id }, 201)
  }

  // ---- Menunggu persetujuan ustadz
  if (p[1] === 'menunggu' && m === 'GET') {
    if (!ustadz) return galat(403, 'Khusus ustadz')
    const { results } = await env.UTAMA.prepare(`SELECT k.id, k.halaman_id, k.letak, k.gundul, k.berharakat, k.asal, k.butir FROM kata k WHERE k.berharakat IS NOT NULL AND k.disetujui = 0 AND k.asal = 'admin' ORDER BY k.halaman_id, k.urut`).all()
    return json(results)
  }

  // ---- Halaman
  if (p[1] === 'halaman' && p.length === 2 && m === 'POST') {
    if (!admin) return galat(403, 'Khusus admin')
    const b = await bacaJson(request)
    const kitab = b?.kitab_id && await env.UTAMA.prepare('SELECT * FROM kitab WHERE id = ?').bind(b.kitab_id).first()
    if (!kitab) return galat(404, 'Kitab tidak ada')
    const web = Array.isArray(b.halaman_web) ? b.halaman_web.map(Number) : []
    if (!web.length || web.length > 4 || web.some((x) => !Number.isInteger(x) || x < 1)) return galat(400, 'halaman_web berisi 1–4 nomor halaman web')
    if (!Array.isArray(b.html) && !kitab.turath_buku) return galat(400, 'Kitab ini tidak punya nomor buku turath; kirim html halaman')
    let htmlList
    try { htmlList = await Promise.all(web.map(async (w, i) => ({ halamanWeb: w, html: Array.isArray(b.html) ? String(b.html[i] ?? '') : await ambilTurath(kitab.turath_buku, w) }))) } catch (e) { return galat(502, 'Gagal mengambil teks: {sebab}', { sebab: e.message }) }
    let hasil
    try { hasil = imporHalaman(htmlList, mushaf(), namaSurah) } catch (e) { return galat(422, e.message) }
    const cetak = hasil.cetak.filter((x) => x != null)
    const awal = b.cetak_awal ?? Math.min(...cetak), akhir = b.cetak_akhir ?? Math.max(...cetak)
    if (!Number.isInteger(awal) || !Number.isInteger(akhir)) return galat(422, 'Nomor halaman cetak tidak terbaca; isi cetak_awal dan cetak_akhir')
    const ada = await env.UTAMA.prepare('SELECT * FROM halaman WHERE kitab_id = ? AND cetak_awal = ? AND cetak_akhir = ?').bind(kitab.id, awal, akhir).first()
    if (ada && ada.status === 'siap') return galat(409, 'Halaman sudah siap dipakai; ubah ke draf dulu')
    const id = ada?.id ?? idAcak('h')
    const asal = JSON.stringify({ sumber: kitab.sumber, buku: kitab.turath_buku, halamanWeb: web, sidik: await Promise.all(htmlList.map((h) => sha256(h.html))), mushaf: 'Tanzil simple 1.0.2', waktu: sekarang(), peringatan: hasil.peringatan })
    const urutan = ada?.urutan ?? ((await env.UTAMA.prepare('SELECT COALESCE(MAX(urutan), 0) + 1 AS n FROM halaman WHERE kitab_id = ?').bind(kitab.id).first()).n)
    const stmt = []
    if (ada) { stmt.push(env.UTAMA.prepare('DELETE FROM kata WHERE halaman_id = ?').bind(id), env.UTAMA.prepare('UPDATE halaman SET asal = ? WHERE id = ?').bind(asal, id)) }
    else stmt.push(env.UTAMA.prepare('INSERT INTO halaman (id, kitab_id, cetak_awal, cetak_akhir, urutan, asal) VALUES (?, ?, ?, ?, ?, ?)').bind(id, kitab.id, awal, akhir, urutan, asal))
    for (const k of hasil.baris) {
      stmt.push(env.UTAMA.prepare('INSERT INTO kata (halaman_id, urut, butir, letak, jenis, bagian, rujukan_teks, rujukan, galat, gundul, berharakat, asal, status, usulan, pembanding, posisi_mushaf, disetujui) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, k.urut, k.butir, k.letak, k.jenis, k.bagian, k.rujukan_teks, k.rujukan, k.galat, k.gundul, k.berharakat, k.asal, k.status, k.usulan, k.pembanding, k.posisi_mushaf, k.disetujui))
    }
    for (let i = 0; i < stmt.length; i += 90) await env.UTAMA.batch(stmt.slice(i, i + 90))
    return json({ id, label: label({ cetak_awal: awal, cetak_akhir: akhir }), ringkas: hitungStatus(hasil.baris), peringatan: hasil.peringatan }, ada ? 200 : 201)
  }

  const hid = p[2]
  if (p[1] === 'halaman' && hid) {
    const h = await env.UTAMA.prepare('SELECT h.*, k.judul AS kitab_judul, k.muhaqqiq FROM halaman h JOIN kitab k ON k.id = h.kitab_id WHERE h.id = ?').bind(hid).first()
    if (!h || (h.status !== 'siap' && !istimewa(orang))) return galat(404, 'Halaman tidak ada')

    if (p.length === 3 && m === 'GET') {
      const { results } = await env.UTAMA.prepare('SELECT * FROM kata WHERE halaman_id = ? ORDER BY urut').bind(hid).all()
      return json(bentukHalaman(h, results, istimewa(orang)))
    }
    if (p[3] === 'siap' && m === 'POST') { if (!admin) return galat(403, 'Khusus admin'); await env.UTAMA.prepare("UPDATE halaman SET status = 'siap' WHERE id = ?").bind(hid).run(); return json({ status: 'siap' }) }
    if (p[3] === 'draf' && m === 'POST') { if (!admin) return galat(403, 'Khusus admin'); await env.UTAMA.prepare("UPDATE halaman SET status = 'draf' WHERE id = ?").bind(hid).run(); return json({ status: 'draf' }) }

    // Rujukan satu kutipan dibetulkan manusia; pencocokan diulang di server dari mushaf.
    if (p[3] === 'rujukan' && m === 'PUT') {
      if (!admin) return galat(403, 'Khusus admin')
      const b = await bacaJson(request)
      const r = bacaRujukanTulis(b?.rujukan)
      if (!r || !Number.isInteger(b.butir) || !Number.isInteger(b.bagian)) return galat(400, 'Isi butir, bagian, dan rujukan "surah:dari-sampai"')
      const { results: grup } = await env.UTAMA.prepare("SELECT * FROM kata WHERE halaman_id = ? AND butir = ? AND bagian = ? AND jenis = 'kutipan' ORDER BY urut").bind(hid, b.butir, b.bagian).all()
      if (!grup.length) return galat(404, 'Kutipan tidak ada')
      const { kata, galat: g } = cocokkanKutipan(grup.map((x) => x.gundul), r, mushaf())
      const stmt = grup.map((x, i) => {
        const k = kata[i]
        // Isian manusia yang sudah ada tidak ditimpa diam-diam.
        if (x.asal === 'admin' || x.asal === 'peserta') return env.UTAMA.prepare('UPDATE kata SET rujukan = ?, galat = ? WHERE id = ?').bind(tulisRujukan(r), g ?? null, x.id)
        return env.UTAMA.prepare('UPDATE kata SET rujukan = ?, galat = ?, berharakat = ?, asal = ?, status = ?, usulan = ?, pembanding = ?, posisi_mushaf = ?, disetujui = ? WHERE id = ?')
          .bind(tulisRujukan(r), g ?? null, k.berharakat, k.asal, k.status, k.usulan ?? null, k.pembanding ?? null, k.posisiMushaf ?? null, k.asal === 'mushaf' ? 1 : 0, x.id)
      })
      await env.UTAMA.batch(stmt)
      return json({ diperbarui: grup.length })
    }
  }

  // ---- Kata: isian manual admin, persetujuan ustadz
  if (p[1] === 'kata' && p[2]) {
    const k = await env.UTAMA.prepare('SELECT k.*, h.status AS status_halaman FROM kata k JOIN halaman h ON h.id = k.halaman_id WHERE k.id = ?').bind(Number(p[2])).first()
    if (!k) return galat(404, 'Kata tidak ada')
    if (p.length === 3 && m === 'PUT') {
      if (!admin && !ustadz) return galat(403, 'Khusus admin atau ustadz')
      if (k.asal === 'mushaf') return galat(409, 'Kata ini terisi dari mushaf; tidak diubah manual')
      const b = await bacaJson(request)
      const bentuk = b?.terima_usulan ? k.usulan : typeof b?.berharakat === 'string' ? nfc(b.berharakat.trim()) : null
      if (!bentuk) return galat(400, k.usulan || b?.terima_usulan ? 'Tidak ada usulan untuk diterima' : 'berharakat wajib diisi')
      if (!HARAKAT_ADA.test(bentuk)) return galat(422, 'Bentuk berharakat harus memuat harakat')
      if (kunciKetat(bentuk) !== kunciKetat(k.gundul)) return galat(422, 'Huruf tidak sama dengan teks matn (hanya harakat yang boleh ditambahkan)')
      // Ustadz yang mengisi/membetulkan langsung disetujui; isian admin menunggu ustadz.
      await env.UTAMA.prepare('UPDATE kata SET berharakat = ?, asal = ?, disetujui = ? WHERE id = ?').bind(bentuk, 'admin', ustadz ? 1 : 0, k.id).run()
      return json({ id: k.id, disetujui: ustadz })
    }
    if (p.length === 3 && m === 'DELETE') {
      if (!admin) return galat(403, 'Khusus admin')
      if (k.asal !== 'admin' || k.disetujui) return galat(409, 'Hanya isian admin yang belum disetujui yang bisa dihapus')
      await env.UTAMA.prepare('UPDATE kata SET berharakat = NULL, asal = NULL WHERE id = ?').bind(k.id).run()
      return json({ id: k.id })
    }
    if (p[3] === 'setujui' && m === 'POST') {
      if (!ustadz) return galat(403, 'Khusus ustadz')
      if (!k.berharakat || k.asal === 'mushaf') return galat(409, 'Tidak ada isian yang perlu disetujui')
      await env.UTAMA.prepare('UPDATE kata SET disetujui = 1 WHERE id = ?').bind(k.id).run()
      return json({ id: k.id, disetujui: true })
    }
  }
  return null
}

/** Peserta hanya mendapat id, gundul, dan letak. Lapis berharakat dan semua petunjuk pencocokan hanya untuk ustadz/admin. */
export function bentukHalaman(h, baris, penuh) {
  const butir = []
  for (const k of baris) {
    let b = butir[k.butir]
    if (!b) b = butir[k.butir] = { butir: k.butir, letak: k.letak, jenis: k.letak === 'Judul' ? 'judul' : 'nomor', bagian: [] }
    let g = b.bagian[k.bagian]
    if (!g) g = b.bagian[k.bagian] = { bagian: k.bagian, jenis: k.jenis, kata: [], ...(penuh ? { rujukan_teks: k.rujukan_teks, rujukan: k.rujukan, galat: k.galat, nama_surah: k.rujukan ? NAMA_SURAH_BALIK[k.rujukan.split(':')[0]] ?? null : null } : {}) }
    g.kata.push(penuh
      ? { id: k.id, gundul: k.gundul, berharakat: k.berharakat, asal: k.asal, status: k.status, usulan: k.usulan, pembanding: k.pembanding, posisi_mushaf: k.posisi_mushaf, disetujui: !!k.disetujui }
      : { id: k.id, gundul: k.gundul })
  }
  return {
    id: h.id, kitab: { id: h.kitab_id, judul: h.kitab_judul, muhaqqiq: h.muhaqqiq }, label: label(h), cetak_awal: h.cetak_awal, cetak_akhir: h.cetak_akhir, status: h.status,
    butir: butir.filter(Boolean).map((b) => ({ ...b, bagian: b.bagian.filter(Boolean) })),
    ...(penuh ? { ringkas: hitungStatus(baris) } : {}),
  }
}
