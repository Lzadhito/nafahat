// Simulasi uji coba 2 minggu dengan data BUATAN (bukan hasil nyata): memeriksa bahwa alur dan perhitungan ukuran
// keberhasilan bekerja. Angka kebiasaan peserta (peluang setor) hanyalah tebakan; ganti dengan data asli di Fase 6 sungguhan.
// Jalankan: node fase6/simulasi.mjs
import { buatRepo } from '../fase1/repo-lokal.mjs';
import { hariLokal, peranHari } from '../fase1/akses.mjs';
import { dummy } from '../fase1/seed.mjs';

const HARI = 14, MULAI = Date.parse('2026-12-07T00:00:00Z'); // Senin
const acak = (() => { let x = 42; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32); })(); // deterministik
const peluang = { adm: 0.9, i1: 0.85, i2: 0.8, i3: 0.7, i4: 0.6, i5: 0.75, a1: 0.8 }; // tebakan

export async function simulasi() {
  const repo = buatRepo(structuredClone(dummy));
  const tgl = (d) => new Date(MULAI + d * 86_400_000).toISOString().slice(0, 10);
  for (let d = 0; d < HARI; d++) await repo.jadwalSimpan('ust', { tanggal: tgl(d), hiwarId: 'h-dummy' });
  const peserta = (await repo.bacaOrang()).filter((o) => o.peran.includes('peserta'));
  const sesi = [];
  for (let d = 0; d < HARI; d++) {
    for (const o of peserta) {
      if (acak() > peluang[o.id] * (d >= 7 ? 0.9 : 1)) continue; // sedikit menurun di minggu kedua
      const waktu = new Date(MULAI + d * 86_400_000 + (o.zona === 'Asia/Seoul' ? 0 : 3600_000) + acak() * 3600_000 * 10);
      const t = hariLokal(o.zona, waktu);
      const pas = await repo.pasanganSaya(o.id, t);
      await repo.tambahSetoran(o.id, { peran: peranHari(t, o.id, pas?.id), audio: 'sim', waktu });
      sesi.push(60 * (3 + acak() * 3)); // detik, tebakan 3-6 menit
    }
  }
  const semua = await repo.daftarSetoran('ust');
  const persen = (a, b) => Math.round((100 * a) / b);
  const per = (dari, sampai) => {
    const n = semua.filter((s) => s.tanggal >= tgl(dari) && s.tanggal < tgl(sampai)).length;
    return persen(n, peserta.length * (sampai - dari));
  };
  // Gabungan lengkap: kedua anggota pasangan setor hari yang sama (ikhwan saja; akhwat berpasangan dengan ustadz).
  let lengkap = 0, total = 0;
  for (let d = 0; d < HARI; d++) {
    const t = tgl(d);
    for (const o of peserta.filter((x) => x.gender === 'ikhwan')) {
      const pas = await repo.pasanganSaya(o.id, t);
      if (!pas || o.id > pas.id) continue;
      total++;
      if ([o.id, pas.id].every((id) => semua.some((s) => s.pemilik === id && s.tanggal === t))) lengkap++;
    }
  }
  return {
    setorPerHariMinggu1: per(0, 7), setorPerHariMinggu2: per(7, 14),
    gabunganLengkap: persen(lengkap, total),
    rataSesiMenit: +(sesi.reduce((a, b) => a + b, 0) / sesi.length / 60).toFixed(1),
    koreksiPerHari: +(semua.length / HARI).toFixed(1),
  };
}

if (process.argv[1].endsWith('simulasi.mjs')) console.log(await simulasi());
