// Membuat public/tilawah/en/<surah>.json dari public/tilawah/<surah>.json: pembagian surat dan teks Arabnya sama,
// terjemahan ayat diganti Saheeh International (QuranEnc, english_saheeh) dan tafsir tiap ayat diganti Al-Mukhtasar
// berbahasa Inggris (QUL, lewat spa5k/tafsir_api). Kutipan buku Tafsīr Ijmāliyy memakai padanannya di
// src/bahasa/en/tafsir.json. Pakai: node scripts/buat-tafsir-en.mjs [folder unduhan]
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const UNDUH = process.argv[2] ?? 'node_modules/.cache/tafsir-en'
const ASAL = {
  s: (n) => `https://quranenc.com/api/v1/translation/sura/english_saheeh/${n}`,
  t: (n) => `https://raw.githubusercontent.com/spa5k/tafsir_api/main/tafsir/en-tafsir-al-mukhtasar/${n}.json`,
}
const ambil = (jenis, n) => {
  const berkas = `${UNDUH}/${jenis}${n}.json`
  if (!existsSync(berkas)) execFileSync('curl', ['-sfL', '--retry', '3', '-o', berkas, ASAL[jenis](n)])
  return JSON.parse(readFileSync(berkas, 'utf8'))
}
const rapi = (x) => x.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim()
const kalimat = (x) => x.match(/[^.?!]+(?:[.?!]+["”’')\]]*|$)\s*/g) ?? [x]

/** Kutipan Al-Mukhtashar: kalimat Inggris pada letak yang sama dengan kutipan Indonesianya di tafsir ayat itu. */
function potongan(kutip, indonesia, inggris) {
  if (inggris.length <= 320) return inggris
  const letak = Math.max(0, indonesia.indexOf(kutip.replace(/^…\s*|\s*…$/g, ''))) / indonesia.length
  const k = kalimat(inggris)
  let i = 0
  for (let lewat = 0; i < k.length - 1 && lewat + k[i].length / 2 < letak * inggris.length; i++) lewat += k[i].length
  let hasil = k[i], j = i + 1
  while (j < k.length && hasil.length < kutip.length && hasil.length + k[j].length <= 360) hasil += k[j++]
  return `${i ? '… ' : ''}${hasil.trim()}${j < k.length ? ' …' : ''}`
}

const kamus = existsSync('src/bahasa/en/tafsir.json') ? JSON.parse(readFileSync('src/bahasa/en/tafsir.json', 'utf8')) : {}
mkdirSync(UNDUH, { recursive: true })
mkdirSync('public/tilawah/en', { recursive: true })
const surah = new Map()
const inggris = (s, n) => {
  if (!surah.has(s)) {
    surah.set(s, {
      arti: new Map(ambil('s', s).result.map((x) => [Number(x.aya), rapi(x.translation)])),
      tafsir: new Map((ambil('t', s).ayahs ?? ambil('t', s)).map((x) => [x.ayah, rapi(x.text)])),
    })
  }
  const d = surah.get(s), arti = d.arti.get(n), tafsir = d.tafsir.get(n)
  if (!arti) throw new Error(`Terjemahan ${s}:${n} tidak ada`)
  return { arti, tafsir: tafsir ?? '' }
}
const kosong = [], tanpaPadanan = []
for (let s = 1; s <= 114; s++) {
  const asal = JSON.parse(readFileSync(`public/tilawah/${s}.json`, 'utf8'))
  const ayat = asal.ayat.map(([ar], i) => {
    const e = inggris(s, i + 1)
    if (!e.tafsir) kosong.push(`${s}:${i + 1}`)
    return [ar, e.arti, e.tafsir]
  })
  const daftar = asal.surat.map((x) => ({
    ...x,
    isi: x.isi.map((k) => {
      if (k.hlm) { if (!kamus[k.kutip]) tanpaPadanan.push(k.kutip); return { ...k, kutip: kamus[k.kutip] ?? k.kutip } }
      const tafsir = inggris(s, k.ayat).tafsir
      return { ...k, kutip: potongan(k.kutip, asal.ayat[k.ayat - 1][2], tafsir) }
    }).filter((k) => k.kutip),
    ...(x.kait && { kait: x.kait.map(([t, n, ar]) => { const e = inggris(t, n); return [t, n, ar, e.arti, e.tafsir] }) }),
  }))
  writeFileSync(`public/tilawah/en/${s}.json`, JSON.stringify({ surat: daftar, ayat }))
}
console.log(`Tanpa tafsir: ${kosong.join(' ') || '-'}. Kutipan buku tanpa padanan: ${tanpaPadanan.length}.`)
