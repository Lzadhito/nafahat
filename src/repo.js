// Repo dummy tunggal untuk seluruh aplikasi: refresh halaman mengulang data awal.
import { buatRepo } from './lib/repo-lokal.js';
import { dummy } from './lib/seed.js';

export const repo = buatRepo(structuredClone(dummy));

// Muat pustaka ABY dari output/ (di luar git) HANYA saat `npm run dev`, agar tidak perlu memilih berkas
// di Atur setiap kali halaman dimuat ulang. Build produksi tidak pernah memuatnya: teks buku tidak boleh
// masuk dist/ (aturan lesson-content). Di produksi admin memuatnya sekali lewat Atur.
export const siap = import.meta.env.DEV
  ? Promise.all(Object.values(import.meta.glob('../output/hiwar-aby2a.json', { import: 'default' }))
    .map(async (muat) => repo.muatPustaka('adm', await muat())))
    .catch((e) => console.warn('Pustaka hiwar tidak dimuat:', e))
  : Promise.resolve();
