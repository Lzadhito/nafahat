#!/usr/bin/env node
// Dipakai saat pemasangan otomatis (GitHub Actions). Untuk tiap database D1 di wrangler.jsonc yang
// database_id-nya masih "GANTI-…", cari database dengan nama itu di akun Cloudflare; bila belum ada,
// buat. Lalu tulis database_id ke wrangler.jsonc (hanya salinan kerja CI, tidak di-commit).
// Butuh CLOUDFLARE_API_TOKEN (izin D1 Edit) dan CLOUDFLARE_ACCOUNT_ID.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'

const berkas = new URL('../wrangler.jsonc', import.meta.url)
// wrangler.jsonc boleh berkomentar (baris //), sedangkan JSON.parse tidak.
const konfig = JSON.parse(readFileSync(berkas, 'utf8').replace(/^\s*\/\/.*$/gm, ''))
const wrangler = (...a) => execFileSync('pnpm', ['exec', 'wrangler', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

function cariId(nama) {
  const keluaran = wrangler('d1', 'list', '--json')
  const daftar = JSON.parse(keluaran.slice(keluaran.indexOf('[')))
  return daftar.find((d) => d.name === nama)?.uuid ?? null
}

let berubah = false
for (const db of konfig.d1_databases) {
  if (!String(db.database_id).startsWith('GANTI')) continue
  let id = cariId(db.database_name)
  if (!id) {
    console.log(`Membuat database D1 ${db.database_name}…`)
    wrangler('d1', 'create', db.database_name)
    id = cariId(db.database_name)
  }
  if (!id) throw new Error(`Tidak bisa menemukan atau membuat database ${db.database_name}`)
  console.log(`${db.binding} → ${db.database_name} (${id})`)
  db.database_id = id
  berubah = true
}
if (berubah) writeFileSync(berkas, JSON.stringify(konfig, null, 2) + '\n')
