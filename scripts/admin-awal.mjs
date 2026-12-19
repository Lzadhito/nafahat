#!/usr/bin/env node
// Dipakai saat pemasangan otomatis (GitHub Actions). Membuat admin pertama dari rahasia ADMIN_TOKEN
// tanpa pernah mencetaknya: hanya sidik SHA-256 yang dikirim ke D1. Aman diulang: id orang
// diturunkan dari sidik, jadi pemasangan berikutnya tidak membuat admin kedua. Mengganti
// ADMIN_TOKEN membuat admin baru dengan tautan baru (cabut yang lama dari layar Admin > Peserta).
// Env: ADMIN_TOKEN (wajib, min. 24 karakter), ADMIN_NAMA (bawaan "Admin"), ADMIN_ZONA (bawaan Asia/Jakarta).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'

const token = process.env.ADMIN_TOKEN || ''
if (!token) { console.log('ADMIN_TOKEN kosong; admin pertama dilewati.'); process.exit(0) }
if (token.length < 24) { console.error('ADMIN_TOKEN terlalu pendek (min. 24 karakter acak).'); process.exit(1) }
if (!/^[A-Za-z0-9_-]+$/.test(token)) { console.error('ADMIN_TOKEN hanya boleh huruf, angka, - dan _ (aman di alamat).'); process.exit(1) }
const nama = process.env.ADMIN_NAMA || 'Admin'
const zona = process.env.ADMIN_ZONA || 'Asia/Jakarta'
const sidik = createHash('sha256').update(token).digest('hex')
const id = 'o' + sidik.slice(0, 18)
const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const sql = `INSERT OR IGNORE INTO orang (id, nama, peran, zona) VALUES (${q(id)}, ${q(nama)}, 'peserta,admin', ${q(zona)}); INSERT OR IGNORE INTO tautan (sha256, orang_id) VALUES (${q(sidik)}, ${q(id)});`
execFileSync('pnpm', ['exec', 'wrangler', 'd1', 'execute', 'nafahat-utama', '--remote', '--command', sql], { stdio: ['ignore', 'ignore', 'inherit'] })
console.log(`Admin pertama siap (${nama}). Buka <alamat>/#t=<ADMIN_TOKEN> untuk masuk.`)
