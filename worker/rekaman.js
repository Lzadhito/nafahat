// API rekaman: unggah per potongan (idempoten), penutupan dengan sidik, dan penyajian audio.
// Audio hanya keluar lewat /api/rekaman/:id/bagian/:b/audio dengan sesi di header Authorization.
import { bolehBacaRekaman, bolehTulisRekaman } from './izin.js'
import { bacaJson, galat, ID_SAH, json, sha256 } from './util.js'

const UKURAN_POTONGAN_MAKS = 1024 * 1024 // klien memakai 512 KB; batas keras 1 MB
const POTONGAN_MAKS_PER_BAGIAN = 40
const BAGIAN_MAKS = 20
const FORMAT_DIIZINKAN = /^audio\/(mp4|webm|mpeg|ogg|aac)(;.*)?$/
const JENIS = ['setoran', 'penjelasan', 'catatan']

export const ambilRekaman = (env, id) => env.UTAMA.prepare('SELECT * FROM rekaman WHERE id = ?').bind(id).first()
const bentuk = (r) => ({ ...r, bagian: JSON.parse(r.bagian ?? 'null'), info: JSON.parse(r.info ?? 'null') })

export async function gabungBagian(env, id, b) {
  const { results } = await env.AUDIO.prepare('SELECT data FROM potongan WHERE rekaman_id = ? AND bagian = ? ORDER BY nomor').bind(id, b).all()
  const bagian = results.map((r) => new Uint8Array(r.data))
  const isi = new Uint8Array(bagian.reduce((s, x) => s + x.byteLength, 0))
  let o = 0
  for (const x of bagian) { isi.set(x, o); o += x.byteLength }
  return isi
}

/** Hapus isi audio sebuah rekaman (metadata tetap, ditandai). */
export async function hapusAudio(env, id) {
  await env.AUDIO.prepare('DELETE FROM potongan WHERE rekaman_id = ?').bind(id).run()
  await env.UTAMA.prepare("UPDATE rekaman SET audio_dihapus = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(id).run()
}

export async function ruteRekaman(request, env, p, orang) {
  if (p[0] !== 'rekaman') return null
  const m = request.method

  // GET /api/rekaman -> milik sendiri; ustadz juga melihat setoran peserta yang sudah utuh
  if (p.length === 1 && m === 'GET') {
    const kolom = 'id, pemilik, cara, status, jenis, bagian, info, dibuat, selesai, audio_dihapus'
    const { results } = orang.peran.includes('ustadz')
      ? await env.UTAMA.prepare(`SELECT ${kolom} FROM rekaman WHERE pemilik = ?1 OR (jenis = 'setoran' AND status = 'utuh') ORDER BY dibuat DESC LIMIT 100`).bind(orang.id).all()
      : await env.UTAMA.prepare(`SELECT ${kolom} FROM rekaman WHERE pemilik = ? ORDER BY dibuat DESC LIMIT 100`).bind(orang.id).all()
    return json(results.map(bentuk))
  }

  const id = p[1]
  if (!ID_SAH.test(id ?? '')) return galat(400, 'ID rekaman tidak sah')
  const rek = await ambilRekaman(env, id)

  // PUT /api/rekaman/:id  {cara, info, jenis}
  if (p.length === 2 && m === 'PUT') {
    if (rek) return rek.pemilik === orang.id ? json({ id, status: rek.status }) : galat(403, 'Bukan rekaman Anda')
    const body = await bacaJson(request)
    if (!body || !['A', 'B'].includes(body.cara)) return galat(400, 'cara harus A atau B')
    const jenis = body.jenis ?? 'setoran'
    if (!JENIS.includes(jenis)) return galat(400, 'Jenis rekaman tidak sah')
    if (jenis !== 'setoran' && !orang.peran.includes('ustadz')) return galat(403, 'Hanya ustadz yang merekam penjelasan')
    await env.UTAMA.prepare('INSERT OR IGNORE INTO rekaman (id, pemilik, cara, jenis, info) VALUES (?, ?, ?, ?, ?)')
      .bind(id, orang.id, body.cara, jenis, JSON.stringify(body.info ?? null).slice(0, 4000)).run()
    return json({ id, status: 'mengunggah' }, 201)
  }

  if (!rek) return galat(404, 'Rekaman tidak ada')
  if (!(await bolehBacaRekaman(env, orang, rek))) return galat(403, 'Tidak berhak atas rekaman ini')
  const pemilik = bolehTulisRekaman(orang, rek)

  if (p.length === 2 && m === 'GET') return json(bentuk(rek))

  if (p.length === 2 && m === 'DELETE') {
    if (!pemilik) return galat(403, 'Hanya pemilik yang boleh menghapus')
    await env.AUDIO.prepare('DELETE FROM potongan WHERE rekaman_id = ?').bind(id).run()
    await env.UTAMA.prepare('DELETE FROM rekaman WHERE id = ?').bind(id).run()
    return json({ dihapus: id })
  }

  if (p[2] === 'diterima' && m === 'GET') {
    if (!pemilik) return galat(403, 'Hanya pemilik')
    const { results } = await env.AUDIO.prepare('SELECT bagian, nomor, ukuran, sha256 FROM potongan WHERE rekaman_id = ? ORDER BY bagian, nomor').bind(id).all()
    return json(results)
  }

  if (p[2] === 'bagian' && p[4] === 'potongan' && m === 'PUT') {
    if (!pemilik) return galat(403, 'Hanya pemilik')
    if (rek.status === 'utuh') return galat(409, 'Rekaman sudah utuh')
    const b = Number(p[3]), n = Number(p[5])
    if (!Number.isInteger(b) || b < 0 || b >= BAGIAN_MAKS || !Number.isInteger(n) || n < 0 || n >= POTONGAN_MAKS_PER_BAGIAN) return galat(400, 'Nomor bagian/potongan tidak sah')
    const data = await request.arrayBuffer()
    if (data.byteLength === 0 || data.byteLength > UKURAN_POTONGAN_MAKS) return galat(413, 'Ukuran potongan tidak sah')
    const sidik = await sha256(data)
    if (sidik !== request.headers.get('x-sha256')) return galat(422, 'Sidik potongan tidak sama; kirim ulang')
    await env.AUDIO.prepare('INSERT OR IGNORE INTO potongan (rekaman_id, bagian, nomor, ukuran, sha256, data) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(id, b, n, data.byteLength, sidik, data).run()
    const ada = await env.AUDIO.prepare('SELECT sha256 FROM potongan WHERE rekaman_id = ? AND bagian = ? AND nomor = ?').bind(id, b, n).first()
    if (ada.sha256 !== sidik) return galat(409, 'Potongan ini sudah ada dengan isi berbeda')
    return json({ bagian: b, nomor: n, ukuran: data.byteLength })
  }

  if (p[2] === 'selesai' && m === 'POST') {
    if (!pemilik) return galat(403, 'Hanya pemilik')
    const body = await bacaJson(request)
    const daftar = body?.bagian
    if (!Array.isArray(daftar) || daftar.length === 0 || daftar.length > BAGIAN_MAKS) return galat(400, 'Daftar bagian tidak sah')
    const { results } = await env.AUDIO.prepare('SELECT bagian, nomor, ukuran, sha256 FROM potongan WHERE rekaman_id = ? ORDER BY bagian, nomor').bind(id).all()
    const masalah = []
    daftar.forEach((bg, b) => {
      if (!FORMAT_DIIZINKAN.test(bg.format ?? '')) masalah.push(`bagian ${b}: format tidak sah`)
      const ada = results.filter((r) => r.bagian === b)
      if (ada.length !== bg.jumlah) masalah.push(`bagian ${b}: ${ada.length} dari ${bg.jumlah} potongan`)
      ada.forEach((r) => { if (bg.sidik?.[r.nomor] !== r.sha256) masalah.push(`bagian ${b} potongan ${r.nomor}: sidik beda`) })
      if (ada.reduce((s, r) => s + r.ukuran, 0) !== bg.ukuran) masalah.push(`bagian ${b}: ukuran beda`)
    })
    if (results.some((r) => r.bagian >= daftar.length)) masalah.push('ada potongan di luar daftar bagian')
    if (!masalah.length) {
      // Sidik seluruh bagian dihitung dari isi yang tersimpan: bukti isinya sama persis dengan di HP.
      for (let b = 0; b < daftar.length; b++) {
        if ((await sha256(await gabungBagian(env, id, b))) !== daftar[b].sha256) masalah.push(`bagian ${b}: sidik berkas beda`)
      }
    }
    if (masalah.length) return json({ utuh: false, masalah }, 409)
    const ringkas = daftar.map((bg) => ({ format: bg.format, jumlah: bg.jumlah, ukuran: bg.ukuran, sha256: bg.sha256, durasiMs: Number(bg.durasiMs) || null }))
    await env.UTAMA.prepare("UPDATE rekaman SET status = 'utuh', bagian = ?, selesai = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(JSON.stringify(ringkas), id).run()
    return json({ utuh: true })
  }

  if (p[2] === 'bagian' && p[4] === 'audio' && m === 'GET') {
    if (rek.status !== 'utuh') return galat(409, 'Rekaman belum utuh')
    if (rek.audio_dihapus) return galat(410, 'Audio sudah dihapus karena masa simpan habis')
    const b = Number(p[3])
    const bagian = JSON.parse(rek.bagian)[b]
    if (!bagian) return galat(404, 'Bagian tidak ada')
    const isi = await gabungBagian(env, id, b)
    return new Response(isi, { headers: { 'content-type': bagian.format, 'content-length': String(isi.byteLength), 'cache-control': 'private, no-store', 'x-sha256': bagian.sha256 } })
  }
  return null
}
