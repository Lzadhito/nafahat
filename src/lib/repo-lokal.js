// Repo data dummy di memori. Antarmukanya dibuat sama dengan yang nanti dipasang ke Supabase:
// semua method async, dan akses audio selalu lewat pemeriksaan bolehDengar (sama seperti RLS).
// Berjalan di Node dan di browser (tanpa modul Node).
import { bolehDengar, hariLokal, menitLokal } from './akses.js';
import { KELAS_AWAL } from './pekan.js';

// Pengingat dikirim paling lambat sekian menit setelah jam pengingat (jika penjadwal sempat mati).
const BATAS_TELAT = 120;

export class Ditolak extends Error {
  constructor(pesan = 'Tidak diizinkan') {
    super(pesan);
    this.status = 403;
  }
}

const acak = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

// `muatSurah(nomor)` (async) memberi data satu surah dari data/quran/surah/ (lihat src/lib/quran.js).
export function buatRepo(awal, muatSurah) {
  const orang = new Map(awal.orang.map((o) => [o.id, structuredClone(o)]));
  const setoran = structuredClone(awal.setoran);
  const koreksi = [];
  let kelas = { ...KELAS_AWAL, ...awal.kelas }; // jadwal kelas nahwu; diatur admin
  // Ayat yang sudah diperiksa ustadz: 's:a' -> { arti: { noKata: teks }, oleh, waktu }. Hanya arti yang berbeda
  // dari arti awal yang disimpan; sumber data tidak pernah diubah, jadi data impor ulang tidak menghapus kerja ustadz.
  const diperiksa = new Map(Object.entries(structuredClone(awal.ayatDiperiksa ?? {})));
  const langganan = new Map(); // orangId -> Map(endpoint -> langganan push)
  const terkirim = new Set(); // 'orangId|tanggal': pengingat hari itu sudah terkirim

  const ambil = (id) => {
    const o = orang.get(id);
    if (!o) throw new Ditolak('Orang tidak ditemukan');
    return o;
  };
  const admin = (id) => {
    if (!ambil(id).peran.includes('admin')) throw new Ditolak();
    return ambil(id);
  };
  const ustadz = (id) => {
    if (!ambil(id).peran.includes('ustadz')) throw new Ditolak();
    return ambil(id);
  };
  const publik = ({ token, ...o }) => o; // token tidak pernah keluar dari repo
  // Isian orang dari layar Atur. Admin tidak bisa membuat orang tanpa nama, zona, atau gender yang sah.
  const periksaOrang = ({ nama, peran, gender, zona }) => {
    if (!nama?.trim()) throw new Ditolak('Nama wajib diisi');
    if (!Array.isArray(peran) || !peran.length || peran.some((x) => !['peserta', 'admin'].includes(x))) throw new Ditolak('Peran tidak valid');
    const peserta = peran.includes('peserta');
    if (peserta && !['ikhwan', 'akhwat'].includes(gender)) throw new Ditolak('Pilih ikhwan atau akhwat');
    try { new Intl.DateTimeFormat('en', { timeZone: zona }); } catch { throw new Ditolak('Zona waktu tidak valid'); }
    return { nama: nama.trim(), peran, gender: peserta ? gender : null, zona };
  };
  // Peserta untuk papan: ikhwan lebih dulu, lalu akhwat.
  const pesertaUrut = () => {
    const peserta = [...orang.values()].filter((o) => o.peran.includes('peserta'));
    return [
      ...peserta.filter((o) => o.gender === 'ikhwan').sort((a, b) => a.id.localeCompare(b.id)),
      ...peserta.filter((o) => o.gender === 'akhwat'),
    ];
  };
  const ambilAyat = async (surah, ayat) => {
    const v = Number.isInteger(surah) && surah >= 1 && surah <= 114 && Number.isInteger(ayat)
      ? (await muatSurah(surah)).find((x) => x.ayat === ayat) : null;
    if (!v) throw new Ditolak('Ayat tidak ditemukan');
    return v;
  };
  const bolehSetoran = (lihat, s) => bolehDengar(lihat, ambil(s.pemilik));

  return {
    async masuk(token) {
      const o = [...orang.values()].find((x) => x.token === token);
      return o ? publik(o) : null;
    },

    async bacaOrang() {
      return [...orang.values()].map(publik);
    },

    // Seperti SELECT dengan RLS: baris yang tidak boleh dilihat tidak pernah dikembalikan. Path audio juga disembunyikan.
    async daftarSetoran(lihatId) {
      const lihat = ambil(lihatId);
      return setoran.filter((s) => bolehSetoran(lihat, s)).map(({ audio, ...meta }) => meta);
    },

    async bacaSetoran(lihatId, id) {
      const lihat = ambil(lihatId);
      const s = setoran.find((x) => x.id === id);
      if (!s || !bolehSetoran(lihat, s)) throw new Ditolak(); // pesan sama untuk "tidak ada" dan "tidak boleh"
      return s;
    },

    // Satu setoran per orang per hari lokalnya (sementara; diganti rekaman mingguan di tugas 8).
    async tambahSetoran(pemilikId, { audio, waktu = new Date() }) {
      const p = ambil(pemilikId);
      const tanggal = hariLokal(p.zona, waktu);
      if (setoran.some((s) => s.pemilik === pemilikId && s.tanggal === tanggal)) {
        throw new Ditolak('Setoran hari ini sudah terkirim');
      }
      const s = { id: acak(6), pemilik: pemilikId, tanggal, audio, waktu: waktu.toISOString() };
      setoran.push(s);
      return s;
    },

    // Antrean hari ini untuk ustadz: setoran dengan tanggal lokal ustadz.
    async antreanUstadz(ustadzId, waktu = new Date()) {
      const u = ustadz(ustadzId);
      const tanggal = hariLokal(u.zona, waktu);
      return setoran
        .filter((s) => s.tanggal === tanggal)
        .map(({ audio, ...meta }) => ({ ...meta, nama: ambil(meta.pemilik).nama, audio, sudahDikoreksi: koreksi.some((k) => k.setoran === meta.id) }));
    },

    async tambahKoreksi(ustadzId, setoranId, { isi }) {
      ustadz(ustadzId);
      if (!setoran.some((s) => s.id === setoranId)) throw new Ditolak('Setoran tidak ditemukan');
      const k = { id: acak(6), setoran: setoranId, isi, waktu: new Date().toISOString(), dari: ustadzId };
      koreksi.push(k);
      return k;
    },

    // Koreksi ikut aturan setoran induknya (pemilik dan ustadz).
    async daftarKoreksi(lihatId, setoranId) {
      const lihat = ambil(lihatId);
      const s = setoran.find((x) => x.id === setoranId);
      if (!s || !bolehSetoran(lihat, s)) throw new Ditolak();
      return koreksi.filter((k) => k.setoran === setoranId).map(({ dari, ...k }) => k);
    },

    // Papan: hanya status setor hari ini tiap peserta. Tanpa audio, tanpa hitungan.
    async papan() {
      return pesertaUrut().map((p) => {
        const hariIni = hariLokal(p.zona, new Date());
        return { id: p.id, nama: p.nama, sudahHariIni: setoran.some((s) => s.pemilik === p.id && s.tanggal === hariIni) };
      });
    },

    // Satu ayat dengan arti efektif tiap kata (arti ustadz bila ada, kalau tidak arti awal).
    // Ayat yang belum diperiksa hanya boleh dibuka ustadz; peserta hanya melihat ayat yang sudah diperiksa.
    async bacaAyat(lihatId, surah, ayat) {
      const lihat = ambil(lihatId);
      const cek = diperiksa.get(`${surah}:${ayat}`);
      if (!cek && !lihat.peran.includes('ustadz')) throw new Ditolak();
      const v = await ambilAyat(surah, ayat);
      return {
        surah, ayat, diperiksa: !!cek,
        kata: v.kata.map((k) => ({ ...structuredClone(k), arti: cek && k.no in cek.arti ? cek.arti[k.no] : k.arti })),
      };
    },

    async daftarAyatDiperiksa(lihatId) {
      ambil(lihatId);
      return [...diperiksa.keys()].map((k) => k.split(':').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1])
        .map(([surah, ayat]) => ({ surah, ayat }));
    },

    // Simpan arti suntingan ustadz dan tandai ayat diperiksa. `arti` = { noKata: teks } untuk kata yang disebut;
    // kata lain tidak berubah. Mengirim kembali arti awal sebuah kata membatalkan suntingannya.
    async periksaAyat(ustadzId, surah, ayat, arti = {}) {
      ustadz(ustadzId);
      const v = await ambilAyat(surah, ayat);
      const baru = { ...diperiksa.get(`${surah}:${ayat}`)?.arti };
      for (const [no, teks] of Object.entries(arti)) {
        const k = v.kata.find((x) => x.no === Number(no));
        if (!k || typeof teks !== 'string') throw new Ditolak(`Kata ${no} tidak ada di ayat ini`);
        if (teks.trim() === k.arti) delete baru[k.no];
        else baru[k.no] = teks.trim();
      }
      diperiksa.set(`${surah}:${ayat}`, { arti: baru, oleh: ustadzId, waktu: new Date().toISOString() });
    },

    async tambahOrang(adminId, data) {
      admin(adminId);
      const o = { id: acak(6), ...periksaOrang(data), token: acak(12) };
      orang.set(o.id, o);
      return o.token; // tautan pribadi baru untuk orang ini
    },

    async ubahOrang(adminId, orangId, data) {
      admin(adminId);
      const o = ambil(orangId);
      if (o.peran.includes('ustadz')) throw new Ditolak('Ustadz tidak diubah dari sini');
      const baru = periksaOrang(data);
      if (orangId === adminId && !baru.peran.includes('admin')) throw new Ditolak('Admin tidak bisa mencabut peran admin sendiri');
      Object.assign(o, baru);
    },

    async bacaKelas() {
      return { ...kelas };
    },

    // Hari 0-6 (0 = Minggu), jam 'HH:MM', zona IANA. Menentukan awal minggu kelas untuk semua orang.
    async setKelas(adminId, { hari, jam, zona }) {
      admin(adminId);
      if (!Number.isInteger(hari) || hari < 0 || hari > 6) throw new Ditolak('Hari kelas tidak valid');
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) throw new Ditolak('Jam kelas tidak valid');
      try { new Intl.DateTimeFormat('en', { timeZone: zona }); } catch { throw new Ditolak('Zona waktu tidak valid'); }
      kelas = { hari, jam, zona };
    },

    async setJam(adminId, orangId, jam) {
      admin(adminId);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(jam)) throw new Ditolak('Jam tidak valid');
      ambil(orangId).jam = jam;
    },

    // Langganan push milik perangkat orang itu sendiri. Tidak ada method untuk membacanya dari layar.
    async simpanLangganan(orangId, sub) {
      ambil(orangId);
      if (!/^https:\/\//.test(sub?.endpoint ?? '') || !sub.keys?.p256dh || !sub.keys?.auth) throw new Ditolak('Langganan tidak valid');
      if (!langganan.has(orangId)) langganan.set(orangId, new Map());
      langganan.get(orangId).set(sub.endpoint, sub);
    },

    async hapusLangganan(orangId, endpoint) {
      langganan.get(orangId)?.delete(endpoint);
    },

    // KHUSUS PENJADWAL (di Supabase: kunci service, bukan klien). Siapa yang harus diingatkan sekarang:
    // peserta, jam pengingat lokalnya sudah lewat (maks BATAS_TELAT menit), belum setor, belum diingatkan hari itu, dan punya perangkat berlangganan.
    async pengingatSiap(waktu = new Date()) {
      const hasil = [];
      for (const o of orang.values()) {
        const subs = langganan.get(o.id);
        if (!o.peran.includes('peserta') || !o.jam || !subs?.size) continue;
        const tanggal = hariLokal(o.zona, waktu);
        const [h, m] = o.jam.split(':');
        const lewat = menitLokal(o.zona, waktu) - (+h * 60 + +m);
        if (lewat < 0 || lewat >= BATAS_TELAT) continue;
        if (terkirim.has(`${o.id}|${tanggal}`) || setoran.some((s) => s.pemilik === o.id && s.tanggal === tanggal)) continue;
        hasil.push({ orangId: o.id, tanggal, langganan: [...subs.values()] });
      }
      return hasil;
    },

    async catatPengingat(orangId, tanggal) {
      terkirim.add(`${orangId}|${tanggal}`);
    },

    async buatUlangToken(adminId, orangId) {
      admin(adminId);
      const o = ambil(orangId);
      o.token = acak(12);
      return o.token;
    },
  };
}
