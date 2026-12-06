// Pemetaan tag Quranic Arabic Corpus (QAC) ke istilah kelas, dan daftar pola yang dipilih ustadz.
// Satu-satunya tempat istilah nahwu/sharaf; data di data/quran/surah/ menyimpan tag mentah QAC.

// jenis (POS QAC) -> [golongan, nama]. Golongan: isim / fi'il / harf.
const JENIS = {
  N: ['isim', 'isim'], PN: ['isim', 'isim alam (nama)'], ADJ: ['isim', 'sifat'],
  PRON: ['isim', 'dhamir'], DEM: ['isim', 'isim isyarah'], REL: ['isim', 'isim maushul'],
  T: ['isim', 'zharf zaman'], LOC: ['isim', 'zharf makan'], IMPN: ['isim', "isim fi'il amr"],
  V: ["fi'il", "fi'il"],
  P: ['harf', 'huruf jar'], CONJ: ['harf', "huruf 'athaf"], NEG: ['harf', 'huruf nafi'],
  INL: ['harf', "huruf muqaththa'ah"], ACC: ['harf', 'huruf nashab'], RES: ['harf', 'huruf hashr'],
  PRO: ['harf', 'huruf nahi'], INC: ['harf', "huruf isti'naf"], AMD: ['harf', 'huruf istidrak'],
  SUB: ['harf', 'huruf mashdar'], COND: ['harf', 'huruf syarat'], SUP: ['harf', 'huruf zaidah'],
  EXL: ['harf', 'huruf tafshil'], INTG: ['harf', 'huruf istifham'], EXP: ['harf', 'adat istitsna'],
  CERT: ['harf', 'huruf tahqiq'], ANS: ['harf', 'huruf jawab'], RET: ['harf', 'huruf idhrab'],
  EXH: ['harf', 'huruf tahdhidh'], INT: ['harf', 'huruf tafsir'], FUT: ['harf', 'huruf istiqbal'],
  SUR: ['harf', "huruf mufaja'ah"], AVR: ['harf', 'huruf zajr'], PREV: ['harf', 'huruf kaaf'],
};

const BENTUK = {
  I: 'فَعَلَ', II: 'فَعَّلَ', III: 'فَاعَلَ', IV: 'أَفْعَلَ', V: 'تَفَعَّلَ', VI: 'تَفَاعَلَ',
  VII: 'اِنْفَعَلَ', VIII: 'اِفْتَعَلَ', IX: 'اِفْعَلَّ', X: 'اِسْتَفْعَلَ', XI: 'اِفْعَالَّ', XII: 'اِفْعَوْعَلَ',
};

// fitur -> { tag QAC -> istilah kelas }
export const ISTILAH = {
  jenis: Object.fromEntries(Object.entries(JENIS).map(([k, [, nama]]) => [k, nama])),
  kasus: { NOM: "marfu'", ACC: 'manshub', GEN: 'majrur' },
  aspek: { PERF: "fi'il madhi", IMPF: "fi'il mudhari'", IMPV: "fi'il amr" },
  mood: { IND: "marfu'", SUBJ: 'manshub', JUS: 'majzum' },
  bentuk: Object.fromEntries(Object.entries(BENTUK).map(([k, v]) => [k, `bentuk ${k} (${v})`])),
  jumlah: { S: 'mufrad', D: 'mutsanna', P: "jamak" },
  gender: { M: 'mudzakkar', F: "muannats" },
};

export const istilah = (fitur, nilai) => ISTILAH[fitur]?.[nilai];

// isim / fi'il / harf untuk satu kode jenis; undefined bila kode tidak dikenal.
export const golongan = (jenis) => JENIS[jenis]?.[0];

// Pola yang boleh dipilih ustadz: satu pasangan (fitur, nilai). `jenis` membatasi kata yang cocok; `grup` mengelompokkan
// pilihan di layar ustadz dan, untuk fitur jenis, membatasi pilihan jawaban kuis ke kelompok yang sama.
const pola = (fitur, daftar, { jenis, grup, nama = (n) => n } = {}) => daftar.map((nilai) => ({
  id: `${fitur}:${nilai}`, fitur, nilai, jenis, grup, nama: nama(ISTILAH[fitur][nilai]),
}));

export const POLA = [
  ...pola('kasus', ['NOM', 'ACC', 'GEN'], { grup: "I'rab isim", nama: (n) => `isim ${n}` }),
  ...pola('aspek', ['PERF', 'IMPF', 'IMPV'], { grup: "Waktu fi'il" }),
  ...pola('mood', ['IND', 'SUBJ', 'JUS'], { jenis: 'V', grup: "I'rab fi'il mudhari'", nama: (n) => `fi'il mudhari' ${n}` }),
  ...pola('bentuk', ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], { jenis: 'V', grup: "Bentuk fi'il", nama: (n) => `fi'il ${n}` }),
  ...pola('jumlah', ['S', 'D', 'P'], { grup: 'Jumlah' }),
  ...pola('gender', ['M', 'F'], { grup: 'Jenis kata' }),
  // Jenis kata dari tag kelas kata QAC; hanya yang sering muncul dan dipelajari di kelas.
  ...pola('jenis', ['PRON', 'REL', 'DEM', 'ADJ', 'PN', 'T', 'LOC'], { grup: 'Jenis isim' }),
  ...pola('jenis', ['P', 'NEG', 'ACC', 'COND', 'CONJ', 'SUB', 'RES', 'INTG', 'CERT', 'PRO'], { grup: 'Huruf' }),
];

export const cariPola = (id) => POLA.find((p) => p.id === id);

// Apakah kata (dari data/quran/surah) memiliki pola ini.
export const cocok = (kata, p) => kata.morf[p.fitur] === p.nilai && (!p.jenis || kata.morf.jenis === p.jenis);

// Opsi jawaban untuk pertanyaan pola: semua nilai fitur dalam urutan tabel, dengan istilahnya.
export const opsiFitur = (fitur) => Object.entries(ISTILAH[fitur]).map(([nilai, nama]) => ({ nilai, nama }));
