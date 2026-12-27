// Pengambil data surah dari sumber terbitan. Tidak ada teks atau arti yang dibuat sendiri.
// - Quran Foundation Content API v4: teks kata (Utsmani) dan arti per kata (Indonesia atau Inggris). Butuh klien OAuth
//   (rahasia QF_CLIENT_ID, QF_CLIENT_SECRET; wrangler secret put).
// - QuranEnc: terjemahan Kementerian Agama RI (indonesian_affairs) dan Saheeh International (english_saheeh).
export const QF_OAUTH = 'https://oauth2.quran.foundation/oauth2/token'
// Aplikasi production diberi scope halus (konsol: "Quran Scope" = content.quran.read: surah, ayat, kata); "content" polos ditolak (invalid_scope).
export const QF_SCOPE = 'content.quran.read'
export const QF_API = 'https://apis.quran.foundation/content/api/v4'
export const QURANENC = 'https://quranenc.com/api/v1/translation/sura'
const TERJEMAH = {
  id: { kunci: 'indonesian_affairs', nama: 'Kementerian Agama RI via QuranEnc (indonesian_affairs)' },
  en: { kunci: 'english_saheeh', nama: 'Saheeh International via QuranEnc (english_saheeh)' },
}

export class TanpaKunci extends Error {}
/** Kegagalan sumber luar. `langkah` dan `status` aman ditampilkan (tanpa rahasia) agar penyebabnya bisa dilacak. */
export class SumberGagal extends Error {
  constructor(langkah, status, pesan, kode) {
    super(pesan)
    this.langkah = langkah
    this.status = status
    this.kode = kode
  }
}

let token = null // { nilai, habis }
async function tokenQF(env, f) {
  if (!env.QF_CLIENT_ID || !env.QF_CLIENT_SECRET) throw new TanpaKunci('Kunci Quran Foundation belum dipasang')
  if (token && token.habis > Date.now() + 60_000) return token.nilai
  const r = await f(QF_OAUTH, {
    method: 'POST',
    headers: { authorization: `Basic ${btoa(`${env.QF_CLIENT_ID}:${env.QF_CLIENT_SECRET}`)}`, 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', scope: QF_SCOPE }).toString(),
  })
  if (!r.ok) {
    // Kode galat OAuth (mis. invalid_scope, invalid_client) bukan rahasia; deskripsinya tidak disertakan.
    const kode = (await r.json().catch(() => ({})))?.error
    throw new SumberGagal('token-qf', r.status, `Token Quran Foundation ditolak (HTTP ${r.status}${typeof kode === 'string' ? ` ${kode}` : ''})`, typeof kode === 'string' ? kode.slice(0, 40).replace(/[^\w-]/g, '') : undefined)
  }
  const d = await r.json()
  token = { nilai: d.access_token, habis: Date.now() + (d.expires_in ?? 3600) * 1000 }
  return token.nilai
}

async function kataQF(env, surah, f, b) {
  const t = await tokenQF(env, f)
  const ayat = []
  for (let hal = 1, total = 1; hal <= total; hal++) {
    const url = `${QF_API}/verses/by_chapter/${surah}?language=${b}&words=true&word_fields=text_uthmani&per_page=50&page=${hal}`
    const r = await f(url, { headers: { 'x-auth-token': t, 'x-client-id': env.QF_CLIENT_ID, accept: 'application/json' } })
    if (!r.ok) throw new SumberGagal('kata-qf', r.status, `Quran Foundation HTTP ${r.status}`)
    const d = await r.json()
    total = d.pagination?.total_pages ?? 1
    for (const v of d.verses) ayat.push({
      a: v.verse_number,
      kata: v.words.filter((w) => w.char_type_name === 'word').map((w) => ({ p: w.position, ar: w.text_uthmani ?? w.text, arti: w.translation?.text ?? null, bahasa: w.translation?.language_name ?? null })),
    })
  }
  return ayat
}

async function terjemahAyat(surah, f, b) {
  const r = await f(`${QURANENC}/${TERJEMAH[b].kunci}/${surah}`, { headers: { accept: 'application/json' } })
  if (!r.ok) throw new SumberGagal('terjemah-quranenc', r.status, `QuranEnc HTTP ${r.status}`)
  const d = await r.json()
  return new Map(d.result.map((x) => [Number(x.aya), b === 'id' ? x.translation : tanpaCatatan(x.translation)]))
}

/** Nomor catatan kaki [12] tidak ditampilkan karena catatannya tidak ikut diambil; selain itu terjemahannya apa adanya. */
const tanpaCatatan = (x) => x.replace(/\[\d+\]/g, '').trim()

/** Satu surah lengkap dalam satu bahasa: kata + arti per kata (QF) dan terjemahan ayat (QuranEnc). */
export async function ambilSurah(env, surah, f = fetch, b = 'id') {
  const [ayat, terjemah] = await Promise.all([kataQF(env, surah, f, b), terjemahAyat(surah, f, b)])
  const bahasa = new Set(ayat.flatMap((a) => a.kata.map((k) => k.bahasa)).filter(Boolean))
  return {
    surah,
    ayat: ayat.sort((x, y) => x.a - y.a).map((a) => ({ a: a.a, terjemah: terjemah.get(a.a) ?? null, kata: a.kata.map(({ p, ar, arti }) => ({ p, ar, arti })) })),
    sumber: { kata: 'Quran Foundation', bahasa_arti: [...bahasa], terjemah: TERJEMAH[b].nama },
  }
}
