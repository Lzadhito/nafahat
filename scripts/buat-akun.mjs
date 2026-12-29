#!/usr/bin/env node
// Membuat akun untuk database lokal (di produksi orang masuk dengan Google). Perannya admin supaya tab Tilawah tampil. Mencetak tautan pribadi dan perintah SQL
// yang dijalankan dengan wrangler. Tautan rahasia; hanya sidik SHA-256 yang masuk ke database.
// Pemakaian: node scripts/buat-akun.mjs <alamat-aplikasi> "<Nama>" [zona]
//   lalu jalankan perintah `wrangler d1 execute nafahat-utama --local --command "…"` yang dicetak.
import { createHash, randomBytes } from 'node:crypto'
const [alamat, nama, zona = 'Asia/Jakarta'] = process.argv.slice(2)
if (!alamat || !nama) { console.error('Pemakaian: node scripts/buat-akun.mjs <alamat> "<Nama>" [zona]'); process.exit(1) }
const id = 'o' + randomBytes(9).toString('hex')
const token = randomBytes(24).toString('base64url')
const sidik = createHash('sha256').update(token).digest('hex')
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const sql = `INSERT INTO orang (id, nama, peran, zona) VALUES (${q(id)}, ${q(nama)}, 'peserta,admin', ${q(zona)}); INSERT INTO tautan (sha256, orang_id) VALUES (${q(sidik)}, ${q(id)});`
console.log(`Tautan pribadi ${nama} (rahasia):\n  ${alamat.replace(/\/$/, '')}/#t=${token}\n`)
console.log('Jalankan:')
console.log(`  pnpm wrangler d1 execute nafahat-utama --local --command ${JSON.stringify(sql)}`)
