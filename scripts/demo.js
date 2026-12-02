// node fase1/demo.mjs — tampilkan siapa boleh melihat apa, dengan data dummy.
import { buatRepo, Ditolak } from '../src/lib/repo-lokal.js';
import { dummy } from '../src/lib/seed.js';

const repo = buatRepo(dummy);
const nama = Object.fromEntries(dummy.orang.map((o) => [o.id, o.nama]));

console.log('Setoran yang bisa dilihat tiap orang (tanpa audio):\n');
for (const o of dummy.orang) {
  const daftar = await repo.daftarSetoran(o.id);
  const isi = daftar.map((s) => `${s.id} (${nama[s.pemilik]})`).join(', ') || '-';
  console.log(`- ${nama[o.id]}: ${isi}`);
}

console.log('\nUsaha Peserta 1 membuka setoran akhwat:');
try {
  await repo.bacaSetoran('i1', 's-a1');
  console.log('  BERHASIL (seharusnya tidak terjadi)');
} catch (e) {
  console.log(e instanceof Ditolak ? `  DITOLAK (${e.status})` : `  galat tak terduga: ${e.message}`);
}
