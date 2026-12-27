// Pengecoh untuk soal arti yang lebih sulit (E8): kata yang bentuk Arabnya mirip, tetapi artinya jelas berbeda.
// Murni, supaya mudah diuji.
import { kerangka, maknaArti } from './kata.js'

// Kata umum yang tidak menentukan arti.
const KATA_UMUM = new Set('yang sangat paling maha amat lebih orang sesuatu suatu para lagi dan atau dengan untuk bagi dari pada kepada dalam oleh telah akan sedang menjadi lain keadaan'.split(' '))

// Kata Indonesia yang bisa saling menggantikan sebagai arti; dua arti sekelompok tidak boleh tampil di satu soal.
const SEARTI = [
  'takut khawatir gentar cemas ngeri khusyuk tunduk', 'goncang guncang gempa getar gerak', 'hati jantung kalbu', 'azab siksa hukum balas', 'bencana malapetaka musibah petaka celaka binasa hancur musnah',
  'neraka api bakar nyala panas', 'surga taman kebun', 'lihat pandang perhati tengok saksi tampak nampak', 'kata bicara firman ucap seru panggil', 'datang tiba sampai hampir dekat', 'pergi berangkat jalan', 'jalan jalur lintas',
  'hardik bentak usir', 'kikir bakhil', 'kafir ingkar durhaka dusta bohong', 'dosa salah jahat buruk zalim aniaya', 'baik bagus indah elok', 'beri anugerah karunia nikmat', 'tahu kenal paham mengerti ilmu', 'cipta jadi buat kerja laku amal',
  'kiamat hari waktu masa', 'malam gelap gulita', 'siang terang cahaya sinar', 'fajar subuh pagi', 'bumi tanah debu', 'langit atap', 'mati wafat bunuh', 'hidup bangkit', 'besar agung mulia tinggi', 'kecil sedikit hina rendah', 'banyak limpah penuh',
  'kuat perkasa keras kuasa', 'tolong bantu lindung', 'teman kawan sahabat pasang istri suami', 'anak putra keturunan', 'budak hamba', 'raja kuasa milik', 'jiwa ruh nyawa', 'harta kaya', 'miskin fakir', 'kembali pulang tobat', 'benci murka marah',
  'cinta sayang kasih kehendak ingin mau', 'syukur puji', 'sembah ibadah sujud', 'kabar berita', 'kitab tulis lembar', 'tanda ayat bukti', 'manusia jiwa diri', 'tuhan allah sembah milik kuasa tuan raja', 'tidak bukan belum jangan', 'ketika apabila kapan saat jika kalau', 'sesungguhnya sungguh hanya', 'apa apakah siapa', 'air hujan', 'laut sungai', 'tinggal diam huni', 'lalai lupa', 'tutup selubung liput', 'sesat', 'gembira senang bahagia', 'cepat segera', 'ambil pegang genggam', 'hitung bilang',
].map((x) => x.split(' '))

const AWALAN = /^(?:meng|mem|men|meny|me|ber|be|di|ter|per|pen|pem|peng|pe|ke|se)(?=\p{L}{4})/u
const pokok = (w) => w.replace(AWALAN, '')
/** Kata penentu dalam satu arti, tanpa kata umum. Bila hanya berisi kata umum, semuanya dipakai. */
function kataPenentu(arti) {
  const semua = maknaArti(arti).flatMap((m) => m.split(' '))
  const isi = semua.filter((w) => w.length > 2 && !KATA_UMUM.has(w))
  return isi.length ? isi : semua
}
const serumpun = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && (a.includes(b) || b.includes(a)))
const kelompok = (kata) => SEARTI.flatMap((g, i) => (g.some((x) => kata.some((w) => w === x || (x.length >= 4 && w.includes(x)) || pokok(w) === x)) ? [i] : []))

/** Dua arti yang bisa sama-sama dianggap benar: berbagi kata penentu ("takut" dan "yang sangat takut") atau searti. */
export function artiBerdekatan(a, b) {
  const x = kataPenentu(a), y = kataPenentu(b)
  if (x.some((v) => y.some((w) => serumpun(v, w) || serumpun(pokok(v), pokok(w))))) return true
  const gx = new Set(kelompok(x))
  return kelompok(y).some((i) => gx.has(i))
}

const hurufKata = (ar) => kerangka(ar).replace(/^ال(?=.{3})/, '')
/** Huruf yang sama menurut urutan (subbarisan terpanjang). */
function hurufSama(a, b) {
  let baris = Array(b.length + 1).fill(0)
  for (const x of a) {
    const baru = [0]
    for (let j = 1; j <= b.length; j++) baru[j] = x === b[j - 1] ? baris[j - 1] + 1 : Math.max(baris[j], baru[j - 1])
    baris = baru
  }
  return baris[b.length]
}
// Kata tugas dan kata ganti (kerangka). Sebagai pengecoh kata benda atau kata kerja, kata sependek ini terlalu mudah disisihkan.
const KATA_TUGAS = new Set('الي الا انا انت انتم اما ام او ان اذ اذا انما هو هي هم هما هن نحن من ما لم لن لا هل في عن علي ثم قد لو كل بل مع الذي ذلك تلك هذا هذه فيما كان ليس اياك يومئذ'.split(' '))
const kataTugas = (k) => KATA_TUGAS.has(kerangka(k.ar))

const tanpaLemah = (h) => h.replace(/[اويءؤئةه]/g, '')
const rasio = (x, y) => (2 * hurufSama(x, y)) / (x.length + y.length || 1)
/** Kemiripan bentuk 0..1; huruf kuat lebih menentukan daripada huruf ا و ي. */
export function kemiripanBentuk(a, b) {
  const x = hurufKata(a), y = hurufKata(b)
  return (rasio(x, y) + rasio(tanpaLemah(x), tanpaLemah(y))) / 2
}
/** Mungkin seakar (tiga huruf kuat yang sama, atau semuanya bila kurang): artinya sering berdekatan. */
function mungkinSeakar(a, b) {
  const x = tanpaLemah(hurufKata(a)), y = tanpaLemah(hurufKata(b))
  const perlu = Math.min(3, Math.max(x.length, y.length))
  return perlu > 0 && hurufSama(x, y) >= perlu
}

/**
 * Sampai `n` pengecoh dari `kolam`: kata inti yang bentuknya paling mirip dengan target, bukan yang seakar, dan artinya
 * tidak berdekatan dengan target maupun satu sama lain (dinilai dari arti Indonesianya). `kolam` sudah dikocok pemanggil, sehingga yang sama mirip bergantian.
 */
export function pengecohMirip(target, kolam, n) {
  const hasil = [], tugas = kataTugas(target)
  const unik = [...new Map(kolam.filter((k) => !k.imbuhan && k.kunci !== target.kunci).map((k) => [k.kunci, k])).values()]
  // Kata tugas diuji di antara kata tugas, kata lain di antara kata lain; yang sejenis selalu didahulukan.
  const calon = unik.map((k) => ({ k, nilai: kemiripanBentuk(target.ar, k.ar) + (kataTugas(k) === tugas ? 1 : 0) })).sort((x, y) => y.nilai - x.nilai)
  for (const { k } of calon) {
    if (hasil.length === n) break
    if (mungkinSeakar(target.ar, k.ar) || [target, ...hasil].some((h) => kerangka(h.ar) === kerangka(k.ar) || artiBerdekatan(h.asal ?? h.arti, k.asal ?? k.arti) || (k.asal && maknaArti(k.arti).some((m) => maknaArti(h.arti).includes(m))))) continue
    hasil.push(k)
  }
  return hasil
}
