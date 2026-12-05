// Membuat data/quran/surah/001.json ... 114.json dari berkas sumber di data/quran/sumber/.
// Jalankan: node scripts/quran-data.js
// Bentuk per surah: [{ ayat, kata: [{ no, teks, arti, morf: {...}, seg: [[bagian, teks, tag]] }] }]
// Morfologi diambil dari segmen STEM kata (QAC memecah kata jadi awalan, STEM, akhiran).
// Arti: arti per lema dari QuranicWords (default, disunting ustadz); kosong bila lema tidak cocok.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUMBER = path.join(AKAR, 'data/quran/sumber');
const KELUAR = path.join(AKAR, 'data/quran/surah');

// Transliterasi Buckwalter yang diperluas JQuranTree (https://corpus.quran.com/java/buckwalter.jsp).
const BW = {
  "'": '\u0621', '>': '\u0623', '&': '\u0624', '<': '\u0625', '}': '\u0626', A: '\u0627', b: '\u0628',
  p: '\u0629', t: '\u062A', v: '\u062B', j: '\u062C', H: '\u062D', x: '\u062E', d: '\u062F', '*': '\u0630',
  r: '\u0631', z: '\u0632', s: '\u0633', $: '\u0634', S: '\u0635', D: '\u0636', T: '\u0637', Z: '\u0638',
  E: '\u0639', g: '\u063A', _: '\u0640', f: '\u0641', q: '\u0642', k: '\u0643', l: '\u0644', m: '\u0645',
  n: '\u0646', h: '\u0647', w: '\u0648', Y: '\u0649', y: '\u064A', F: '\u064B', N: '\u064C', K: '\u064D',
  a: '\u064E', u: '\u064F', i: '\u0650', '~': '\u0651', o: '\u0652', '^': '\u0653', '#': '\u0654',
  '`': '\u0670', '{': '\u0671', ':': '\u06DC', '@': '\u06DF', '"': '\u06E0', '[': '\u06E2', ';': '\u06E3',
  ' ': ' ', ',': '\u06E5', '.': '\u06E6', '!': '\u06E8', '-': '\u06EA', '+': '\u06EB', '%': '\u06EC', ']': '\u06ED',
};

export function keArab(bw) {
  return [...bw].map((c) => {
    if (!(c in BW)) throw new Error(`Karakter Buckwalter tidak dikenal: ${JSON.stringify(c)} di ${bw}`);
    return BW[c];
  }).join('');
}

// Untuk mencocokkan lema: buang harakat dan tanda, samakan bentuk alif/ya/ta marbutah.
export const kunciHuruf = (s) => s
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
  .replace(/[أإآٱءؤئ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

// Baris QAC -> Map 'surah:ayat:kata' -> segmen [{ bagian, bw, tag, fitur: [..] }], urut seperti di berkas.
export function bacaQac(teks) {
  const kata = new Map();
  for (const baris of teks.replace(/\r/g, '').split('\n')) {
    if (!baris.startsWith('(')) continue;
    const [lok, bw, tag, fitur] = baris.split('\t');
    const [s, a, k] = lok.slice(1, -1).split(':');
    const kunci = `${+s}:${+a}:${+k}`;
    const f = fitur.split('|');
    if (!kata.has(kunci)) kata.set(kunci, []);
    kata.get(kunci).push({ bagian: f[0], bw, tag, fitur: f });
  }
  return kata;
}

// Indeks arti per lema: kunciHuruf(lema) -> [{ akar, kategori, arti }]. Akar QuranicWords berbentuk "س-م-و".
export function bangunIndeksArti(daftar) {
  const indeks = new Map();
  for (const w of daftar) {
    if (!w.arti) continue;
    const k = kunciHuruf(w.arabic);
    if (!indeks.has(k)) indeks.set(k, []);
    indeks.get(k).push({ akar: kunciHuruf((w.root || '').replace(/-/g, '')), kategori: w.category, arabic: w.arabic, arti: w.arti });
  }
  return indeks;
}

// Kategori QuranicWords (noun/verb/particle) dari kode POS QAC.
const kategoriPos = (jenis) => (jenis === 'V' ? 'verb' : ['N', 'PN', 'ADJ'].includes(jenis) ? 'noun' : 'particle');

// Seperti kunciHuruf tetapi harakat dan syaddah dipertahankan (membedakan malik / malak / mulk).
const kunciBerharakat = (s) => s
  .replace(/[\u0653-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
  .replace(/[أإآٱءؤئ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');

// Lema + akar + kategori harus cocok. Bila lebih dari satu entri cocok (homograf tanpa harakat),
// dipilih yang harakatnya sama persis; bila masih ambigu, arti dikosongkan untuk diisi ustadz.
function cariArti(indeks, lema, akar, jenis) {
  const calon = (indeks.get(kunciHuruf(lema)) || [])
    .filter((c) => c.kategori === kategoriPos(jenis) && c.akar === kunciHuruf(akar || ''));
  if (calon.length <= 1) return calon[0]?.arti || '';
  const persis = calon.filter((c) => kunciBerharakat(c.arabic) === kunciBerharakat(lema));
  return persis.length === 1 ? persis[0].arti : '';
}

const PGN = /^([123])?([MF])?([SDP])?$/;
const BENTUK = /^\((I{1,3}|IV|VI{0,3}|IX|XI{0,2}|X)\)$/;

function morfologi(segmen, indeks) {
  const stems = segmen.filter((s) => s.bagian === 'STEM');
  const utama = stems.find((s) => s.fitur.some((t) => t.startsWith('ROOT:')))
    || stems.find((s) => s.tag !== 'P') || stems[0];
  const nilai = (awalan) => {
    const t = utama.fitur.find((x) => x.startsWith(awalan));
    return t ? t.slice(awalan.length) : null;
  };
  const jenis = nilai('POS:');
  const akar = nilai('ROOT:') && keArab(nilai('ROOT:'));
  // Angka di akhir lema QAC (maE2, huwd2) hanya penanda homograf; dibuang.
  const lemaBw = nilai('LEM:');
  const lemma = lemaBw && keArab(lemaBw.replace(/\d+$/, ''));
  const token = (daftar) => utama.fitur.find((t) => daftar.includes(t)) || null;
  const aspek = token(['PERF', 'IMPF', 'IMPV']);
  const moodTag = nilai('MOOD:');
  const pgn = utama.fitur.find((t) => t !== '' && PGN.test(t) && !/^[123]$/.test(t));
  const [, , gender, jumlah] = pgn ? pgn.match(PGN) : [];
  const bentukTag = utama.fitur.map((t) => t.match(BENTUK)).find(Boolean);
  const morf = {
    jenis,
    akar,
    lemma,
    kasus: token(['NOM', 'ACC', 'GEN']),
    // Bentuk I tidak ditandai di QAC; untuk kata kerja diturunkan di sini.
    bentuk: bentukTag ? bentukTag[1] : (jenis === 'V' ? 'I' : null),
    aspek,
    // Mood indikatif tidak ditandai di QAC; untuk mudhari' diturunkan di sini.
    mood: moodTag || (aspek === 'IMPF' ? 'IND' : null),
    jumlah: jumlah || null,
    gender: gender || null,
  };
  for (const k of Object.keys(morf)) if (morf[k] === null) delete morf[k];
  return { morf, arti: lemma ? cariArti(indeks, lemma, akar, jenis) : '' };
}

// Mengembalikan { surah: Map(nomor -> [{ayat, kata}]), laporan }.
export function bangunSurah(qac, indeks) {
  const surah = new Map();
  const laporan = { kata: 0, tanpaArti: 0, noKataTidakUrut: [] };
  const terakhir = new Map(); // 's:a' -> nomor kata terakhir
  for (const [kunci, segmen] of qac) {
    const [s, a, k] = kunci.split(':').map(Number);
    const ayatKey = `${s}:${a}`;
    if (!surah.has(s)) surah.set(s, new Map());
    const perAyat = surah.get(s);
    if (!perAyat.has(a)) perAyat.set(a, { ayat: a, kata: [] });
    if ((terakhir.get(ayatKey) || 0) + 1 !== k) laporan.noKataTidakUrut.push(kunci);
    terakhir.set(ayatKey, k);
    const { morf, arti } = morfologi(segmen, indeks);
    perAyat.get(a).kata.push({
      no: k,
      teks: keArab(segmen.map((x) => x.bw).join('')),
      arti,
      morf,
      // Kata satu segmen tanpa awalan/akhiran: seg sama dengan teks, jadi tidak ditulis.
      ...(segmen.length > 1 ? { seg: segmen.map((x) => [x.bagian, keArab(x.bw), x.tag]) } : {}),
    });
    laporan.kata++;
    if (!arti) laporan.tanpaArti++;
  }
  const hasil = new Map([...surah].map(([s, perAyat]) => [s, [...perAyat.values()]]));
  return { surah: hasil, laporan };
}

export function tulisSemua() {
  const qac = bacaQac(fs.readFileSync(path.join(SUMBER, 'quranic-corpus-morphology-0.4.txt'), 'utf8'));
  const arti = JSON.parse(fs.readFileSync(path.join(SUMBER, 'quranicwords-arti-id.json'), 'utf8'));
  const { surah, laporan } = bangunSurah(qac, bangunIndeksArti(arti));
  fs.mkdirSync(KELUAR, { recursive: true });
  for (const [s, ayat] of surah) {
    const isi = `[\n${ayat.map((a) => JSON.stringify(a)).join(',\n')}\n]\n`;
    fs.writeFileSync(path.join(KELUAR, `${String(s).padStart(3, '0')}.json`), isi);
  }
  return { surah: surah.size, ...laporan };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const r = tulisSemua();
  console.log(`${r.surah} surah, ${r.kata} kata, ${r.tanpaArti} kata tanpa arti default (${(100 * r.tanpaArti / r.kata).toFixed(1)}%).`);
  if (r.noKataTidakUrut.length) console.log('Nomor kata tidak berurutan di:', r.noKataTidakUrut.join(' '));
}
