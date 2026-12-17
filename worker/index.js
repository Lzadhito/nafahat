// Worker fase 0: menyajikan halaman uji (static assets) dan API rekaman.
// Audio hanya keluar lewat /api/rekaman/:id/bagian/:b/audio dengan token di header Authorization.

const UKURAN_POTONGAN_MAKS = 1024 * 1024 // klien memakai 512 KB; batas keras 1 MB
const POTONGAN_MAKS_PER_BAGIAN = 40
const BAGIAN_MAKS = 20
const FORMAT_DIIZINKAN = /^audio\/(mp4|webm|mpeg|ogg|aac)(;.*)?$/

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
const galat = (status, pesan) => json({ galat: pesan }, status)
const heks = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
const sha256 = async (data) => heks(await crypto.subtle.digest('SHA-256', data))
const ID_SAH = /^[A-Za-z0-9_-]{8,64}$/

/** Token uji: env.TOKEN_UJI = JSON {"<sha256 token>": {"nama": "...", "peran": "peserta"|"ustadz"}} */
async function siapa(request, env) {
  const h = request.headers.get('authorization') ?? ''
  const m = h.match(/^Bearer\s+(\S+)$/)
  if (!m) return null
  let daftar
  try { daftar = JSON.parse(env.TOKEN_UJI ?? '{}') } catch { return null }
  const orang = daftar[await sha256(new TextEncoder().encode(m[1]))]
  return orang ? { nama: orang.nama, peran: orang.peran } : null
}

const bolehBaca = (orang, rek) => rek.pemilik === orang.nama || orang.peran === 'ustadz'

async function ambilRekaman(env, id) {
  return env.UTAMA.prepare('SELECT * FROM rekaman WHERE id = ?').bind(id).first()
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/api/')) return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 })
    try {
      return await api(request, env, url)
    } catch (e) {
      console.error(e)
      return galat(500, 'Kesalahan server')
    }
  },
}

async function api(request, env, url) {
  const p = url.pathname.split('/').filter(Boolean).slice(1) // tanpa "api"
  const m = request.method

  if (p[0] === 'sehat' && m === 'GET') return json({ ok: true })

  const orang = await siapa(request, env)
  if (!orang) return galat(401, 'Butuh token yang sah')

  if (p[0] === 'saya' && m === 'GET') return json(orang)

  if (p[0] !== 'rekaman') return galat(404, 'Tidak ada')

  // GET /api/rekaman
  if (p.length === 1 && m === 'GET') {
    const q = orang.peran === 'ustadz'
      ? env.UTAMA.prepare("SELECT id, pemilik, cara, status, bagian, info, dibuat, selesai FROM rekaman WHERE status = 'utuh' OR pemilik = ? ORDER BY dibuat DESC LIMIT 100").bind(orang.nama)
      : env.UTAMA.prepare('SELECT id, pemilik, cara, status, bagian, info, dibuat, selesai FROM rekaman WHERE pemilik = ? ORDER BY dibuat DESC LIMIT 100').bind(orang.nama)
    const { results } = await q.all()
    return json(results.map((r) => ({ ...r, bagian: JSON.parse(r.bagian ?? 'null'), info: JSON.parse(r.info ?? 'null') })))
  }

  const id = p[1]
  if (!ID_SAH.test(id ?? '')) return galat(400, 'ID rekaman tidak sah')
  const rek = await ambilRekaman(env, id)

  // PUT /api/rekaman/:id  {cara, info}
  if (p.length === 2 && m === 'PUT') {
    if (rek) return rek.pemilik === orang.nama ? json({ id, status: rek.status }) : galat(403, 'Bukan rekaman Anda')
    const body = await request.json().catch(() => null)
    if (!body || !['A', 'B'].includes(body.cara)) return galat(400, 'cara harus A atau B')
    await env.UTAMA.prepare('INSERT OR IGNORE INTO rekaman (id, pemilik, cara, info) VALUES (?, ?, ?, ?)')
      .bind(id, orang.nama, body.cara, JSON.stringify(body.info ?? null).slice(0, 4000)).run()
    return json({ id, status: 'mengunggah' }, 201)
  }

  if (!rek) return galat(404, 'Rekaman tidak ada')
  if (!bolehBaca(orang, rek)) return galat(403, 'Tidak berhak atas rekaman ini')
  const pemilik = rek.pemilik === orang.nama

  // GET /api/rekaman/:id
  if (p.length === 2 && m === 'GET') return json({ ...rek, bagian: JSON.parse(rek.bagian ?? 'null'), info: JSON.parse(rek.info ?? 'null') })

  // DELETE /api/rekaman/:id
  if (p.length === 2 && m === 'DELETE') {
    if (!pemilik) return galat(403, 'Hanya pemilik yang boleh menghapus')
    await env.AUDIO.prepare('DELETE FROM potongan WHERE rekaman_id = ?').bind(id).run()
    await env.UTAMA.prepare('DELETE FROM rekaman WHERE id = ?').bind(id).run()
    return json({ dihapus: id })
  }

  // GET /api/rekaman/:id/diterima -> daftar potongan yang sudah ada (untuk melanjutkan unggahan)
  if (p[2] === 'diterima' && m === 'GET') {
    if (!pemilik) return galat(403, 'Hanya pemilik')
    const { results } = await env.AUDIO.prepare('SELECT bagian, nomor, ukuran, sha256 FROM potongan WHERE rekaman_id = ? ORDER BY bagian, nomor').bind(id).all()
    return json(results)
  }

  // PUT /api/rekaman/:id/bagian/:b/potongan/:n   (badan = byte potongan, header x-sha256)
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

  // POST /api/rekaman/:id/selesai  {bagian: [{format, jumlah, ukuran, sha256, sidik: [..], durasiMs}]}
  if (p[2] === 'selesai' && m === 'POST') {
    if (!pemilik) return galat(403, 'Hanya pemilik')
    const body = await request.json().catch(() => null)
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
        const isi = await gabungBagian(env, id, b)
        if ((await sha256(isi)) !== daftar[b].sha256) masalah.push(`bagian ${b}: sidik berkas beda`)
      }
    }
    if (masalah.length) return json({ utuh: false, masalah }, 409)
    const ringkas = daftar.map((bg) => ({ format: bg.format, jumlah: bg.jumlah, ukuran: bg.ukuran, sha256: bg.sha256, durasiMs: Number(bg.durasiMs) || null }))
    await env.UTAMA.prepare("UPDATE rekaman SET status = 'utuh', bagian = ?, selesai = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?").bind(JSON.stringify(ringkas), id).run()
    return json({ utuh: true })
  }

  // GET /api/rekaman/:id/bagian/:b/audio
  if (p[2] === 'bagian' && p[4] === 'audio' && m === 'GET') {
    if (rek.status !== 'utuh') return galat(409, 'Rekaman belum utuh')
    const b = Number(p[3])
    const bagian = JSON.parse(rek.bagian)[b]
    if (!bagian) return galat(404, 'Bagian tidak ada')
    const isi = await gabungBagian(env, id, b)
    return new Response(isi, { headers: { 'content-type': bagian.format, 'content-length': String(isi.byteLength), 'cache-control': 'private, no-store', 'x-sha256': bagian.sha256 } })
  }

  return galat(404, 'Tidak ada')
}

async function gabungBagian(env, id, b) {
  const { results } = await env.AUDIO.prepare('SELECT data FROM potongan WHERE rekaman_id = ? AND bagian = ? ORDER BY nomor').bind(id, b).all()
  const bagian = results.map((r) => new Uint8Array(r.data))
  const isi = new Uint8Array(bagian.reduce((s, x) => s + x.byteLength, 0))
  let o = 0
  for (const x of bagian) { isi.set(x, o); o += x.byteLength }
  return isi
}
