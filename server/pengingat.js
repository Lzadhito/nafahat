// Pengingat push terjadwal. Isi pesan tanpa token dan tanpa data pribadi: hanya ajakan membuka aplikasi.
// Jalankan `jalankanPengingat` tiap 5 menit dari penjadwal apa pun (cron); aman dipanggil berulang.
import { fileURLToPath } from 'node:url';

// Isi pesan per jenis. `tag` membuat dua jenis pada hari Sabtu tampil sebagai dua notifikasi, bukan saling menimpa.
export const ISI = {
  harian: { judul: 'Waktunya belajar', isi: 'Lima soal kuis hari ini menunggumu.', url: './', tag: 'pengingat-harian' },
  mingguan: { judul: 'Rekam bacaan minggu ini', isi: 'Hari ini hari yang disarankan untuk merekam bacaan ayat minggu ini.', url: './', tag: 'pengingat-mingguan' },
};

// `kirim(langganan, isi)` melempar galat ber-statusCode bila ditolak layanan push (404/410 = perangkat sudah tidak berlangganan).
export async function jalankanPengingat(repo, kirim, waktu = new Date()) {
  const log = { terkirim: 0, dihapus: 0, gagal: 0 };
  for (const { orangId, tanggal, jenis, langganan } of await repo.pengingatSiap(waktu)) {
    let ada = false;
    for (const sub of langganan) {
      try {
        await kirim(sub, ISI[jenis]);
        ada = true;
        log.terkirim++;
      } catch (e) {
        if ([404, 410].includes(e.statusCode)) {
          await repo.hapusLangganan(orangId, sub.endpoint);
          log.dihapus++;
        } else log.gagal++;
      }
    }
    if (ada) await repo.catatPengingat(orangId, tanggal, jenis); // semua gagal sementara: dicoba lagi pada putaran berikutnya
  }
  return log;
}

// Pengirim sungguhan (web-push). Kunci dari berkas rahasia lewat `node --env-file=<berkas>`.
export async function pengirimWebPush() {
  const webpush = await import('web-push');
  const { VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
  if (!VAPID_PUBLIC || !VAPID_PRIVATE || !VAPID_SUBJECT) throw new Error('Kunci VAPID belum ada. Jalankan: node scripts/buat-kunci.js');
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);
  return (sub, isi) => webpush.sendNotification(sub, JSON.stringify(isi), { TTL: 3600 });
}

// Uji tangan: node --env-file=<berkas rahasia> server/pengingat.js langganan.json
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { readFileSync } = await import('node:fs');
  const sub = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  await (await pengirimWebPush())(sub, ISI.harian);
  console.log('Terkirim.');
}
