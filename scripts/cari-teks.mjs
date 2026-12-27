// Mencari teks tampilan yang belum lewat t()/tj(), dan kunci yang belum ada di kamus Inggris.
// Pakai: node scripts/cari-teks.mjs [berkas…] (tanpa berkas: seluruh src dan worker). Dipakai juga oleh uji bahasa.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseSync } from '@babel/core'

const AKAR = fileURLToPath(new URL('..', import.meta.url))
const FUNGSI = new Set(['t', 'tj'])
const ATRIBUT = new Set(['aria-label', 'title', 'placeholder', 'alt', 'label', 'judul', 'teks', 'tombol'])
const LEWATI = /^(src\/bahasa|worker\/data|worker\/pengingat|src\/lib\/pengingat|src\/lib\/sirah\/gambar|src\/lib\/matn\/(cocokkan|gerbang|impor|laporan|mushaf|turath)|src\/lib\/mufradat\/pengecoh|src\/lib\/perangkat|src\/lib\/mufradat\/imbuhan)/
// Yang dilewati: pesan pengingat (dikirim lewat WhatsApp, tetap Indonesia), alat olah data, daftar kata pembanding arti Indonesia, dan nama browser. Arti imbuhan diperiksa test/unit/bahasa.test.js.
// Nama dan istilah yang sama di semua bahasa, nama galat browser, dan nilai jenis baris matn.
const SAMA = /^(Nafahat|XP|QS\.|English|Indonesia|Bahasa \/ Language|Quran Foundation|Quranic Arabic Corpus|Tafsīr Ijmāliyy 30 Juz|Muslim|Judul|\w+Error)$/
const huruf = (s) => /\p{Script=Latin}{2}/u.test(s) && !SAMA.test(s.trim())
/** Teks tampilan pada umumnya: diawali huruf besar, atau berisi beberapa kata berhuruf kecil. Kelas CSS, SQL, dan jalur tidak termasuk. */
const sepertiTeks = (s) => huruf(s) && !/[[\]<>]|--|^(SELECT|INSERT|UPDATE|DELETE|Bearer|Content|Asia\/)|\b(btn|text-|px-|flex|bg-)/.test(s) && (/^[●▶■❚↺✓✕ ]*\p{Lu}\p{Ll}+/u.test(s) || /^\p{Ll}{2,}( \p{Ll}{2,})+/u.test(s.trim()))

export function berkasSumber(dir) {
  return readdirSync(AKAR + dir).flatMap((n) => { const j = `${dir}/${n}`; return statSync(AKAR + j).isDirectory() ? berkasSumber(j) : /\.jsx?$/.test(n) && !LEWATI.test(j) ? [j] : [] })
}

/** @returns {{lolos: {letak: string, teks: string}[], kunci: {letak: string, teks: string}[]}} lolos = belum diterjemahkan; kunci = teks yang dipakai t()/tj()/galat() atau kartu beranda. */
export function periksa(berkas) {
  const kode = readFileSync(AKAR + berkas, 'utf8')
  const ast = parseSync(kode, { filename: AKAR + berkas, configFile: false, babelrc: false, sourceType: 'module', parserOpts: { plugins: ['jsx', 'importAttributes'] } })
  const lolos = [], kunci = [], server = berkas.startsWith('worker/')
  const catat = (ke, n, teks) => ke.push({ letak: `${berkas}:${n.loc.start.line}`, teks })
  const isiTeks = (n) => (n?.type === 'StringLiteral' ? n.value : null)
  const jalan = (n, ctx) => {
    if (!n || typeof n !== 'object') return
    if (Array.isArray(n)) { for (const x of n) jalan(x, ctx); return }
    if (!n.type || n.type === 'ImportDeclaration') return
    if (n.type === 'CallExpression') {
      const nama = n.callee.name
      const arg = FUNGSI.has(nama) ? n.arguments[0] : server && nama === 'galat' ? n.arguments[1] : null
      if (arg) {
        const cabang = (x) => (x.type === 'ConditionalExpression' ? [...cabang(x.consequent), ...cabang(x.alternate)] : x.type === 'LogicalExpression' ? [...cabang(x.left), ...cabang(x.right)] : [x])
        for (const x of cabang(arg)) { if (isiTeks(x) != null) catat(kunci, x, x.value); else if (x.type === 'TemplateLiteral') catat(lolos, x, 'template literal sebagai kunci: ' + kode.slice(x.start, x.end)) }
        for (const x of n.arguments) if (x !== arg) jalan(x, ctx)
        return
      }
      if (n.callee.object?.name === 'console') return
    }
    if (n.type === 'JSXText') { if (huruf(n.value)) catat(lolos, n, n.value.replace(/\s+/g, ' ')); return }
    if (n.type === 'JSXAttribute') {
      const nama = n.name.name ?? `${n.name.namespace?.name}:${n.name.name?.name}`
      if (isiTeks(n.value) != null) { if (ATRIBUT.has(nama) && huruf(n.value.value)) catat(lolos, n, `${nama}="${n.value.value}"`); return }
      if (['class', 'd', 'style', 'viewBox'].includes(nama)) return
    }
    if (server && n.type === 'ObjectProperty' && ['judul', 'teks', 'galat'].includes(n.key.name) && isiTeks(n.value) != null) { catat(kunci, n, n.value.value); return }
    if (!server && n.type === 'StringLiteral' && sepertiTeks(n.value)) catat(lolos, n, n.value)
    if (!server && n.type === 'TemplateLiteral' && n.quasis.some((q) => sepertiTeks(q.value.cooked) || / \p{Ll}{3,} |^\p{Ll}{3,} $/u.test(q.value.cooked)) && sepertiTeksPola(n)) catat(lolos, n, kode.slice(n.start, n.end))
    for (const [k, v] of Object.entries(n)) if (!['loc', 'leadingComments', 'trailingComments', 'innerComments', 'tokens', 'errors'].includes(k)) jalan(v, ctx)
  }
  const sepertiTeksPola = (n) => !/[<>]|^kata |\b(btn|card|rounded|kata-|pilihan|mkata)\b/.test(n.quasis.map((q) => q.value.cooked).join(''))
  jalan(ast.program ?? ast, {})
  return { lolos, kunci }
}

export const KAMUS_EN = () => Object.assign({}, ...['server', 'sirah', 'pahami', 'ayat', 'antarmuka'].map((f) => JSON.parse(readFileSync(`${AKAR}src/bahasa/en/${f}.json`, 'utf8'))))

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const kamus = KAMUS_EN(), berkas = process.argv.slice(2)
  const hasil = (berkas.length ? berkas : [...berkasSumber('src'), ...berkasSumber('worker')]).map(periksa)
  const lolos = hasil.flatMap((h) => h.lolos), kurang = hasil.flatMap((h) => h.kunci).filter((k) => !(k.teks in kamus))
  console.log(`Belum lewat t(): ${lolos.length}`); for (const x of lolos) console.log(`  ${x.letak}  ${x.teks}`)
  console.log(`Belum ada di kamus Inggris: ${kurang.length}`); for (const x of kurang) console.log(`  ${x.letak}  ${x.teks}`)
  process.exitCode = lolos.length ? 1 : 0
}
