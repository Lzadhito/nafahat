// Repo dummy tunggal untuk seluruh aplikasi: refresh halaman mengulang data awal.
import { buatRepo } from './lib/repo-lokal.js';
import { dummy } from './lib/seed.js';

export const repo = buatRepo(structuredClone(dummy));

// Muat pustaka ABY dari output/ (di luar git) bila berkasnya ada saat dev atau build,
// agar tidak perlu memilih berkas di Atur setiap kali halaman dimuat ulang.
// Build dari mesin tanpa berkas itu (mis. dari git) tetap jalan, hanya tanpa pustaka.
export const siap = Promise.all(Object.values(import.meta.glob('../output/hiwar-aby2a.json', { import: 'default' }))
  .map(async (muat) => repo.muatPustaka('adm', await muat())))
  .catch((e) => console.warn('Pustaka hiwar tidak dimuat:', e));
