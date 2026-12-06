// Repo data dummy di memori. Antarmukanya dibuat sama dengan yang nanti dipasang ke Supabase:
// semua method async, dan akses audio selalu lewat pemeriksaan bolehDengar (sama seperti RLS).
// Berjalan di Node dan di browser (tanpa modul Node).
import { bolehDengar, bolehLihatKuis, hariLokal, menitLokal } from './akses.js';
import { tanpaHarakat } from './arab.js';
import { buatKuis, sumberUtama } from './kuis.js';
import { awalPekan, kelasBerikutnya, KELAS_AWAL, sabtuPekan } from './pekan.js';
import { dihindari } from './surah.js';
import { cariPola } from './tata-bahasa.js';

// Pengingat dikirim paling lambat sekian menit setelah jam pengingat (jika penjadwal sempat mati).
const BATAS_TELAT = 120;
const JAM_PENGINGAT = '18:00'; // jam pengingat awal peserta baru, menurut zona waktunya sendiri

export class Ditolak extends Error {
  constructor(pesan = 'Tidak diizinkan') {
    super(pesan);
    this.status = 403;
  }
}

const acak = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

// `muatSurah(nomor)` (async) memberi data satu surah dari data/quran/surah/, `muatPola(id)` indeks satu pola
// dari data/quran/pola/ (lihat src/lib/quran.js).
export function buatRepo(awal, muatSurah, muatPola) {
  const orang = new Map(awal.orang.map((o) => [o.id, structuredClone(o)]));
  // Rekaman mingguan: { id, pemilik, pekan (awalPekan, ISO), ayat: { surah, ayat }, audio, waktu }; satu per (pemilik, pekan).
  const rekaman = structuredClone(awal.rekaman ?? []);
  const koreksi = [];
  const kuis = structuredClone(awal.kuis ?? []); // penyelesaian pertama per orang per tanggal lokal: { pemilik, tanggal, jawaban, benar, waktu }
  let kelas = { ...KELAS_AWAL, ...awal.kelas }; // jadwal kelas nahwu; diatur admin
  // Ayat yang sudah diperiksa ustadz: 's:a' -> { arti: { noKata: teks }, oleh, waktu }. Hanya arti yang berbeda
  // dari arti awal yang disimpan; sumber data tidak pernah diubah, jadi data impor ulang tidak menghapus kerja ustadz.
  const diperiksa = new Map(Object.entries(structuredClone(awal.ayatDiperiksa ?? {})));
  // Pilihan ustadz per minggu kelas: kunci = awalPekan (ISO) -> { pola, ayat: [[surah, ayat]], bacaan: [surah, ayat] }.
  const pekanan = new Map();
  const langganan = new Map(); // orangId -> Map(endpoint -> langganan push)
  const terkirim = new Set(); // 'orangId|jenis|tanggal': pengingat jenis itu pada hari itu sudah terkirim (harian dan mingguan dicatat terpisah)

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
  // Peserta untuk papan: urut nama (tetap, bukan menurut kinerja); nama kembar diurut menurut id.
  const pesertaUrut = () => [...orang.values()].filter((o) => o.peran.includes('peserta'))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }) || a.id.localeCompare(b.id));
  const ambilAyat = async (surah, ayat) => {
    const v = Number.isInteger(surah) && surah >= 1 && surah <= 114 && Number.isInteger(ayat)
      ? (await muatSurah(surah)).find((x) => x.ayat === ayat) : null;
    if (!v) throw new Ditolak('Ayat tidak ditemukan');
    return v;
  };
  // Ayat untuk minggu ini hanya boleh yang sudah diperiksa (aturan "ayat diperiksa"); mengembalikan [surah, ayat].
  const ayatDiperiksa = async (a) => {
    await ambilAyat(a?.surah, a?.ayat);
    if (!diperiksa.has(`${a.surah}:${a.ayat}`)) throw new Ditolak(`Ayat ${a.surah}:${a.ayat} belum diperiksa`);
    return [a.surah, a.ayat];
  };
  const ubahPekan = (waktu, ubah) => {
    const kunci = awalPekan(kelas, waktu);
    pekanan.set(kunci, { ...pekanan.get(kunci), ...ubah });
  };
  // Ayat dengan arti yang berlaku (arti ustadz bila ada, kalau tidak arti awal).
  const ayatBerlaku = async (surah, ayat) => {
    const cek = diperiksa.get(`${surah}:${ayat}`);
    const v = await ambilAyat(surah, ayat);
    return { surah, ayat, kata: v.kata.map((k) => ({ ...structuredClone(k), arti: cek && k.no in cek.arti ? cek.arti[k.no] : k.arti })) };
  };
  const urutRef = (daftar) => daftar.map((k) => k.split(':').map(Number)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // Bahan kuis dan ayat rekaman untuk minggu kelas pada `waktu`: hanya ayat yang sudah diperiksa.
  const bahanKuis = async (waktu) => {
    const ini = awalPekan(kelas, waktu);
    const lalu = awalPekan(kelas, new Date(Date.parse(ini) - 1));
    const ayat = async (daftar) => Promise.all(daftar.filter(([s, a]) => diperiksa.has(`${s}:${a}`)).map(([s, a]) => ayatBerlaku(s, a)));
    const semua = await ayat(urutRef([...diperiksa.keys()]));
    const pilihan = await ayat(pekanan.get(ini)?.ayat ?? []);
    return { pola: pekanan.get(ini)?.pola ?? null, polaLalu: pekanan.get(lalu)?.pola ?? null, pilihan, semua };
  };
  // Kuis satu orang pada tanggal lokalnya; null bila belum siap.
  const susunKuis = async (p, waktu) => buatKuis(hariLokal(p.zona, waktu), await bahanKuis(waktu));
  // Ayat rekaman minggu ini: pilihan ustadz; bila tidak ada, ayat pertama dari sumber kuis minggu itu. null bila belum ada ayat diperiksa.
  const ayatRekaman = async (waktu) => {
    const b = pekanan.get(awalPekan(kelas, waktu))?.bacaan;
    if (b) return { surah: b[0], ayat: b[1] };
    const v = sumberUtama(await bahanKuis(waktu)).utama[0];
    return v ? { surah: v.surah, ayat: v.ayat } : null;
  };
  const peserta = (id) => {
    const o = ambil(id);
    if (!o.peran.includes('peserta')) throw new Ditolak(); // ustadz tidak mengerjakan kuis
    return o;
  };
  const bolehRekaman = (lihat, r) => bolehDengar(lihat, ambil(r.pemilik));

  return {
    async masuk(token) {
      const o = [...orang.values()].find((x) => x.token === token);
      return o ? publik(o) : null;
    },

    async bacaOrang() {
      return [...orang.values()].map(publik);
    },

    // Seperti SELECT dengan RLS: baris yang tidak boleh dilihat tidak pernah dikembalikan. Path audio juga disembunyikan.
    async daftarRekaman(lihatId) {
      const lihat = ambil(lihatId);
      return rekaman.filter((r) => bolehRekaman(lihat, r)).map(({ audio, ...meta }) => structuredClone(meta));
    },

    async bacaRekaman(lihatId, id) {
      const lihat = ambil(lihatId);
      const r = rekaman.find((x) => x.id === id);
      if (!r || !bolehRekaman(lihat, r)) throw new Ditolak(); // pesan sama untuk "tidak ada" dan "tidak boleh"
      return structuredClone(r);
    },

    // Tugas rekaman peserta untuk minggu kelas pada `waktu`. Ayat hanya bertanda tanpa harakat; teks berharakat baru
    // diberikan setelah ustadz mengoreksi, supaya tidak terbaca saat merekam. `rekaman` = kiriman minggu ini atau null.
    async bacaTugas(lihatId, waktu = new Date()) {
      const p = peserta(lihatId);
      const pekan = awalPekan(kelas, waktu);
      const kirim = rekaman.find((r) => r.pemilik === p.id && r.pekan === pekan);
      const info = { pekan, ditutup: kelasBerikutnya(kelas, waktu), sabtu: sabtuPekan(pekan, p.zona), ayat: null, rekaman: null, koreksi: [], berharakat: null };
      const ref = kirim?.ayat ?? await ayatRekaman(waktu);
      if (!ref) return info;
      const v = await ayatBerlaku(ref.surah, ref.ayat);
      const catatan = kirim ? koreksi.filter((k) => k.rekaman === kirim.id).map(({ dari, ...k }) => structuredClone(k)) : [];
      return {
        ...info,
        ayat: { surah: ref.surah, ayat: ref.ayat, kata: v.kata.map(({ no, teks }) => ({ no, teks: tanpaHarakat(teks) })) },
        rekaman: kirim ? { id: kirim.id, audio: kirim.audio, waktu: kirim.waktu } : null,
        koreksi: catatan,
        berharakat: catatan.length ? v.kata.map(({ no, teks }) => ({ no, teks })) : null,
      };
    },

    // Satu rekaman per peserta per minggu kelas. `pekan` (opsional) = minggu yang tampil di layar; bila sudah berganti
    // (kelas berikutnya sudah mulai), kiriman ditolak. Sesudah terkirim tidak bisa diganti.
    async kirimRekaman(pemilikId, { audio, pekan, waktu = new Date() }) {
      const p = peserta(pemilikId);
      const ini = awalPekan(kelas, waktu);
      if (pekan !== undefined && pekan !== ini) throw new Ditolak('Tugas minggu itu sudah ditutup');
      if (typeof audio !== 'string' || !audio) throw new Ditolak('Rekaman kosong');
      if (rekaman.some((r) => r.pemilik === p.id && r.pekan === ini)) throw new Ditolak('Rekaman minggu ini sudah terkirim');
      const ayat = await ayatRekaman(waktu);
      if (!ayat) throw new Ditolak('Ayat rekaman belum siap');
      const r = { id: acak(6), pemilik: p.id, pekan: ini, ayat, audio, waktu: waktu.toISOString() };
      rekaman.push(r);
      const { audio: _, ...meta } = r;
      return structuredClone(meta);
    },

    // Antrean ustadz: rekaman minggu kelas pada `waktu`, dengan teks berharakat ayatnya (peserta melihat yang tanpa harakat).
    async antreanUstadz(ustadzId, waktu = new Date()) {
      ustadz(ustadzId);
      const pekan = awalPekan(kelas, waktu);
      const hasil = [];
      for (const r of rekaman.filter((x) => x.pekan === pekan)) {
        const v = await ambilAyat(r.ayat.surah, r.ayat.ayat);
        hasil.push({
          id: r.id, pemilik: r.pemilik, nama: ambil(r.pemilik).nama, pekan, ayat: { ...r.ayat }, audio: r.audio, waktu: r.waktu,
          kata: v.kata.map(({ no, teks }) => ({ no, teks })), sudahDikoreksi: koreksi.some((k) => k.rekaman === r.id),
        });
      }
      return hasil;
    },

    // Catatan singkat ustadz: teks, suara (audio), atau keduanya.
    async tambahKoreksi(ustadzId, rekamanId, { isi = '', audio = null }) {
      ustadz(ustadzId);
      if (!rekaman.some((r) => r.id === rekamanId)) throw new Ditolak('Rekaman tidak ditemukan');
      const teks = typeof isi === 'string' ? isi.trim() : '';
      if (!teks && !audio) throw new Ditolak('Catatan kosong');
      const k = { id: acak(6), rekaman: rekamanId, isi: teks, audio: audio || null, waktu: new Date().toISOString(), dari: ustadzId };
      koreksi.push(k);
      return structuredClone(k);
    },

    // Koreksi ikut aturan rekaman induknya (pemilik dan ustadz).
    async daftarKoreksi(lihatId, rekamanId) {
      const lihat = ambil(lihatId);
      const r = rekaman.find((x) => x.id === rekamanId);
      if (!r || !bolehRekaman(lihat, r)) throw new Ditolak();
      return koreksi.filter((k) => k.rekaman === rekamanId).map(({ dari, ...k }) => structuredClone(k));
    },

    // Papan: hanya apakah tiap peserta sudah belajar hari ini (kuis hari itu sudah selesai, menurut hari lokalnya).
    // Tanpa nilai, hitungan, audio, atau rekaman; urutan tetap menurut nama.
    async papan(waktu = new Date()) {
      return pesertaUrut().map((p) => {
        const hariIni = hariLokal(p.zona, waktu);
        return { id: p.id, nama: p.nama, sudahHariIni: kuis.some((k) => k.pemilik === p.id && k.tanggal === hariIni) };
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

    // Kuis hari ini (tanggal lokal peserta): `pertanyaan` null bila belum siap; `selesai` = hasil penyelesaian pertama, atau null.
    async bacaKuis(lihatId, waktu = new Date()) {
      const p = peserta(lihatId);
      const tanggal = hariLokal(p.zona, waktu);
      const rekam = kuis.find((x) => x.pemilik === p.id && x.tanggal === tanggal);
      return { tanggal, pertanyaan: await susunKuis(p, waktu), selesai: rekam ? structuredClone(rekam) : null };
    },

    // Simpan penyelesaian PERTAMA hari ini. `jawaban` = id pilihan untuk tiap soal, urut. Penyelesaian berikutnya (latihan ulang)
    // tidak mengubah apa pun; yang dikembalikan tetap catatan pertama. Nilai dihitung di sini, bukan dipercaya dari layar.
    async selesaiKuis(pemilikId, jawaban, waktu = new Date()) {
      const p = peserta(pemilikId);
      const tanggal = hariLokal(p.zona, waktu);
      const ada = kuis.find((x) => x.pemilik === p.id && x.tanggal === tanggal);
      if (ada) return structuredClone(ada);
      const soal = await susunKuis(p, waktu);
      if (!soal) throw new Ditolak('Kuis hari ini belum siap');
      if (!Array.isArray(jawaban) || jawaban.length !== soal.length || jawaban.some((j, i) => !soal[i].opsi.some((o) => o.id === j))) {
        throw new Ditolak('Jawaban tidak lengkap');
      }
      const baru = { pemilik: p.id, tanggal, jawaban: [...jawaban], benar: soal.filter((s, i) => s.benar === jawaban[i]).length, waktu: waktu.toISOString() };
      kuis.push(baru);
      return structuredClone(baru);
    },

    // Hasil kuis satu orang pada satu tanggal; hanya pemiliknya. Pesan sama untuk "tidak ada" dan "tidak boleh".
    async bacaHasilKuis(lihatId, pemilikId, tanggal) {
      const lihat = ambil(lihatId);
      const pemilik = orang.get(pemilikId);
      if (!pemilik || !bolehLihatKuis(lihat, pemilik)) throw new Ditolak();
      const rekam = kuis.find((x) => x.pemilik === pemilikId && x.tanggal === tanggal);
      return rekam ? structuredClone(rekam) : null;
    },

    async daftarAyatDiperiksa(lihatId) {
      ambil(lihatId);
      return urutRef([...diperiksa.keys()]).map(([surah, ayat]) => ({ surah, ayat }));
    },

    // Simpan arti suntingan ustadz dan tandai ayat diperiksa. `arti` = { noKata: teks } untuk kata yang disebut;
    // kata lain tidak berubah. Mengirim kembali arti awal sebuah kata membatalkan suntingannya.
    async periksaAyat(ustadzId, surah, ayat, arti = {}) {
      ustadz(ustadzId);
      const v = await ambilAyat(surah, ayat);
      if (dihindari(surah)) throw new Ditolak('Juz 29 dan 30 tidak dipakai (sudah dihafal para murid)');
      const baru = { ...diperiksa.get(`${surah}:${ayat}`)?.arti };
      for (const [no, teks] of Object.entries(arti)) {
        const k = v.kata.find((x) => x.no === Number(no));
        if (!k || typeof teks !== 'string') throw new Ditolak(`Kata ${no} tidak ada di ayat ini`);
        if (teks.trim() === k.arti) delete baru[k.no];
        else baru[k.no] = teks.trim();
      }
      diperiksa.set(`${surah}:${ayat}`, { arti: baru, oleh: ustadzId, waktu: new Date().toISOString() });
    },

    // Pilihan minggu kelas yang berjalan pada `waktu`: pola, ayat pilihan, dan ayat rekaman. Semua anggota boleh membaca
    // (kuis dibuat dari sini); ayat di dalamnya selalu sudah diperiksa.
    async bacaPekan(lihatId, waktu = new Date()) {
      ambil(lihatId);
      const kunci = awalPekan(kelas, waktu);
      const p = pekanan.get(kunci) ?? {};
      const ayat = ([surah, a]) => ({ surah, ayat: a });
      return { pekan: kunci, pola: p.pola ?? null, ayat: (p.ayat ?? []).map(ayat), bacaan: p.bacaan ? ayat(p.bacaan) : null };
    },

    // Ayat yang memuat pola ini, urut mushaf, dari indeks (tanpa membuka 114 surah). `surah` (opsional) membatasi ke satu surah;
    // `dari`/`jumlah` memotong halaman. Tiap hasil membawa kata ayatnya dengan `cocok: true` pada kata yang berpola itu.
    // Hanya ustadz (pencarian untuk memilih ayat).
    async cariAyat(ustadzId, polaId, { surah, dari = 0, jumlah = 20 } = {}) {
      ustadz(ustadzId);
      if (!cariPola(polaId)) throw new Ditolak('Pola tidak dikenal');
      if (surah !== undefined && !(Number.isInteger(surah) && surah >= 1 && surah <= 114)) throw new Ditolak('Surah tidak valid');
      if (!Number.isInteger(dari) || dari < 0 || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > 100) throw new Ditolak('Halaman tidak valid');
      const semua = Object.entries(await muatPola(polaId))
        .map(([k, no]) => ({ ref: k.split(':').map(Number), no }))
        .filter(({ ref }) => !dihindari(ref[0]) && (surah === undefined || ref[0] === surah));
      const hasil = [];
      for (const { ref: [s, a], no } of semua.slice(dari, dari + jumlah)) {
        const v = await ambilAyat(s, a);
        hasil.push({ surah: s, ayat: a, diperiksa: diperiksa.has(`${s}:${a}`), kata: v.kata.map((k) => ({ no: k.no, teks: k.teks, cocok: no.includes(k.no) })) });
      }
      return { total: semua.length, hasil };
    },

    // Pola minggu ini: id dari POLA (tata-bahasa.js), atau null untuk mengosongkan.
    async setPola(ustadzId, polaId, waktu = new Date()) {
      ustadz(ustadzId);
      if (polaId !== null && !cariPola(polaId)) throw new Ditolak('Pola tidak dikenal');
      ubahPekan(waktu, { pola: polaId });
    },

    // Mengganti seluruh daftar ayat pilihan minggu ini. `daftar` = [{ surah, ayat }], semuanya harus sudah diperiksa.
    async setAyatPekan(ustadzId, daftar, waktu = new Date()) {
      ustadz(ustadzId);
      const unik = new Map();
      for (const a of daftar) { const x = await ayatDiperiksa(a); unik.set(x.join(':'), x); }
      ubahPekan(waktu, { ayat: [...unik.values()] });
    },

    // Ayat yang direkam peserta minggu ini; harus sudah diperiksa. null untuk mengosongkan.
    async setAyatBacaan(ustadzId, a, waktu = new Date()) {
      ustadz(ustadzId);
      ubahPekan(waktu, { bacaan: a === null ? null : await ayatDiperiksa(a) });
    },

    async tambahOrang(adminId, data) {
      admin(adminId);
      const baru = periksaOrang(data);
      const o = { id: acak(6), ...baru, ...(baru.peran.includes('peserta') ? { jam: JAM_PENGINGAT } : {}), token: acak(12) }; // jam pengingat awal 18:00 waktu lokalnya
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

    // Jam pengingat harian 'HH:MM' di zona orang itu. Peserta mengubah jamnya sendiri; admin boleh mengubah jam siapa pun.
    async setJam(pelakuId, orangId, jam) {
      const pelaku = ambil(pelakuId);
      if (!pelaku.peran.includes('admin') && !(pelakuId === orangId && pelaku.peran.includes('peserta'))) throw new Ditolak();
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

    // KHUSUS PENJADWAL (di Supabase: kunci service, bukan klien). Siapa yang harus diingatkan sekarang. Syarat umum: peserta,
    // punya perangkat berlangganan, jam pengingat lokalnya sudah lewat (maks BATAS_TELAT menit), belum diingatkan untuk jenis itu hari itu.
    //   harian: kuis hari itu (tanggal lokalnya) belum selesai.
    //   mingguan: hari ini Sabtu lokalnya, rekaman minggu kelas ini belum terkirim, dan ayat rekaman sudah ada.
    // Satu orang bisa muncul dua kali pada hari Sabtu (satu per jenis).
    async pengingatSiap(waktu = new Date()) {
      const hasil = [];
      const pekan = awalPekan(kelas, waktu);
      const adaAyat = !!(await ayatRekaman(waktu));
      for (const o of orang.values()) {
        const subs = langganan.get(o.id);
        if (!o.peran.includes('peserta') || !o.jam || !subs?.size) continue;
        const tanggal = hariLokal(o.zona, waktu);
        const [h, m] = o.jam.split(':');
        const lewat = menitLokal(o.zona, waktu) - (+h * 60 + +m);
        if (lewat < 0 || lewat >= BATAS_TELAT) continue;
        const siap = (jenis) => hasil.push({ orangId: o.id, tanggal, jenis, langganan: [...subs.values()] });
        if (!terkirim.has(`${o.id}|harian|${tanggal}`) && !kuis.some((k) => k.pemilik === o.id && k.tanggal === tanggal)) siap('harian');
        if (adaAyat && sabtuPekan(pekan, o.zona) === tanggal && !terkirim.has(`${o.id}|mingguan|${tanggal}`)
          && !rekaman.some((r) => r.pemilik === o.id && r.pekan === pekan)) siap('mingguan');
      }
      return hasil;
    },

    async catatPengingat(orangId, tanggal, jenis = 'harian') {
      terkirim.add(`${orangId}|${jenis}|${tanggal}`);
    },

    async buatUlangToken(adminId, orangId) {
      admin(adminId);
      const o = ambil(orangId);
      o.token = acak(12);
      return o.token;
    },
  };
}
