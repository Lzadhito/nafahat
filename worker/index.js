// Worker Nafahat: menyajikan aplikasi (static assets) dan API.
import { rutePublik, ruteSaya, siapa } from './auth.js'
import { ruteBelajar } from './belajar.js'
import { ruteIstiqamah } from './istiqamah.js'
import { ruteTeman } from './teman.js'
import { ruteIsiMufradat, ruteMufradat } from './mufradat.js'
import { rutePindah } from './pindah.js'
import { ruteSirah } from './sirah.js'
import { ruteTilawah } from './tilawah.js'
import { galat, json } from './util.js'

/** Rute berurutan; tiap rute mengembalikan Response, atau null bila bukan miliknya. */
const RUTE = [ruteSaya, ruteMufradat, ruteSirah, ruteTilawah, ruteBelajar, ruteTeman, rutePindah]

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
  if (p[0] === 'sehat' && request.method === 'GET') return json({ ok: true })
  const publik = await rutePublik(request, env, p)
  if (publik) return publik
  const istiqamah = await ruteIstiqamah(request, env, p)
  if (istiqamah) return istiqamah
  const isi = await ruteIsiMufradat(request, env, p)
  if (isi) return isi
  const orang = await siapa(request, env)
  if (!orang) return galat(401, 'Perlu masuk')
  for (const rute of RUTE) {
    const hasil = await rute(request, env, p, orang)
    if (hasil) return hasil
  }
  return galat(404, 'Tidak ada')
}
