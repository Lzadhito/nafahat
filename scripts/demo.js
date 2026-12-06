// node fase1/demo.mjs — tampilkan siapa boleh melihat apa, dengan data dummy.
import { buatRepo, Ditolak } from '../src/lib/repo-lokal.js';
import { dummy } from '../src/lib/seed.js';

const repo = buatRepo(dummy);
const nama = Object.fromEntries(dummy.orang.map((o) => [o.id, o.nama]));

console.log('Rekaman yang bisa dilihat tiap orang (tanpa audio):\n');
for (const o of dummy.orang) {
  const daftar = await repo.daftarRekaman(o.id);
  const isi = daftar.map((s) => `${s.id} (${nama[s.pemilik]})`).join(', ') || '-';
  console.log(`- ${nama[o.id]}: ${isi}`);
}

console.log('\nUsaha Peserta 1 membuka rekaman akhwat:');
try {
  await repo.bacaRekaman('i1', 'r-a1');
  console.log('  BERHASIL (seharusnya tidak terjadi)');
} catch (e) {
  console.log(e instanceof Ditolak ? `  DITOLAK (${e.status})` : `  galat tak terduga: ${e.message}`);
}
