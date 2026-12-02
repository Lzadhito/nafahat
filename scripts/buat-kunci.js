// Dijalankan pemilik SEKALI: membuat sepasang kunci VAPID.
// Privat masuk ke berkas rahasia di root (sudah di .gitignore), publik ke src/vapid-publik.js.
import { existsSync, writeFileSync } from 'node:fs';
import * as webpush from 'web-push';

const RAHASIA = new URL('../.env', import.meta.url);
if (existsSync(RAHASIA)) throw new Error('Berkas rahasia sudah ada; hapus dulu kalau memang mau kunci baru (semua langganan lama jadi tidak berlaku).');
const k = webpush.generateVAPIDKeys();
writeFileSync(RAHASIA, `VAPID_PUBLIC=${k.publicKey}\nVAPID_PRIVATE=${k.privateKey}\n# Ganti dengan email kontak admin (diminta layanan push)\nVAPID_SUBJECT=mailto:GANTI-EMAIL-ADMIN@example.com\n`, { mode: 0o600 });
writeFileSync(new URL('../src/vapid-publik.js', import.meta.url), `// Kunci publik VAPID (bukan rahasia). Kunci privatnya ada di berkas rahasia.\nexport const VAPID_PUBLIK = '${k.publicKey}';\n`);
console.log('Selesai. Isi VAPID_SUBJECT dengan email admin.');
