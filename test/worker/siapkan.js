import { applyD1Migrations, env } from 'cloudflare:test'
import { sha256 } from '../../worker/util.js'
await applyD1Migrations(env.UTAMA, env.MIGRASI_UTAMA)

// Orang contoh. Sesi: "sesi-<id>", tautan: "tautan-<id>".
export const ORANG = [
  { id: 'dito', nama: 'Dito', zona: 'Asia/Jakarta' },
  { id: 'budi', nama: 'Budi', zona: 'Asia/Jakarta' },
  { id: 'lain', nama: 'Lain', zona: 'Asia/Jakarta' },
  { id: 'korea', nama: 'Kim', zona: 'Asia/Seoul' },
]
for (const o of ORANG) {
  await env.UTAMA.prepare('INSERT OR IGNORE INTO orang (id, nama, zona, wa) VALUES (?, ?, ?, ?)').bind(o.id, o.nama, o.zona, '6281200000' + o.id.length).run()
  await env.UTAMA.prepare('INSERT OR IGNORE INTO sesi (sha256, orang_id) VALUES (?, ?)').bind(await sha256(`sesi-${o.id}`), o.id).run()
  await env.UTAMA.prepare('INSERT OR IGNORE INTO tautan (sha256, orang_id) VALUES (?, ?)').bind(await sha256(`tautan-${o.id}`), o.id).run()
}
