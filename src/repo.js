// Repo dummy tunggal untuk seluruh aplikasi: refresh halaman mengulang data awal.
import { buatRepo } from './lib/repo-lokal.js';
import { muatPola, muatSurah } from './lib/quran.js';
import { dummy } from './lib/seed.js';

export const repo = buatRepo(structuredClone(dummy), muatSurah, muatPola);
