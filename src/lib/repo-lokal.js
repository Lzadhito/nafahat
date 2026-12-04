// Repo data dummy di memori. Antarmukanya dibuat sama dengan yang nanti dipasang ke Supabase:
// semua method async, dan akses audio selalu lewat pemeriksaan bolehDengar (sama seperti RLS).
// Berjalan di Node dan di browser (tanpa modul Node).
import { bolehDengar, hariLokal, menitLokal } from './akses.js';
import { sisiHiwar } from './jadwal.js';
import { rangkaian } from './papan.js';

// Pengingat dikirim paling lambat sekian menit setelah jam pengingat (jika penjadwal sempat mati).
const BATAS_TELAT = 120;

export class Ditolak extends Error {
  constructor(pesan = 'Tidak diizinkan') {
    super(pesan);
    this.status = 403;
  }
}

// Baris hiwar yang sah: peran dan teks terisi. Nomor dihitung ulang dari urutan; `ragu` (catatan keraguan) opsional.
function periksaBaris(baris) {
  if (!Array.isArray(baris) || !baris.length) throw new Ditolak('Hiwar butuh minimal satu baris');
  return baris.map((b, i) => {
    if (!String(b?.peran ?? '').trim() || !String(b?.teks ?? '').trim()) throw new Ditolak(`Baris ${i + 1}: peran dan teks wajib diisi`);
    return { no: i + 1, peran: b.peran, teks: b.teks, ...(b.ragu ? { ragu: b.ragu } : {}) };
  });
}

// Penetapan sisi hanya menyimpan tokoh yang masih ada di baris; hasil efektifnya tidak boleh mengosongkan satu sisi.
function periksaSisi(baris, atur = {}) {
  const tokoh = new Set(baris.map((b) => b.peran));
  const simpan = {};
  for (const [t, v] of Object.entries(atur)) {
    if (v !== 'A' && v !== 'B') throw new Ditolak('Sisi harus A atau B');
    if (tokoh.has(t)) simpan[t] = v;
  }
  const sisi = Object.values(sisiHiwar(baris, simpan));
  if (tokoh.size >= 2 && (!sisi.includes('A') || !sisi.includes('B'))) throw new Ditolak('Sisi A dan B masing-masing butuh minimal satu tokoh');
  return simpan;
}

const acak = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

export function buatRepo(awal) {
  const orang = new Map(awal.orang.map((o) => [o.id, structuredClone(o)]));
  const setoran = structuredClone(awal.setoran);
  const hiwar = structuredClone(awal.hiwar ?? []);
  const jadwal = structuredClone(awal.jadwal ?? []);
  const koreksi = [];
  let ukuranPotongan = 8; // baris per hari; 8 baris = 4 pasang tanya-jawab. Diatur admin.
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

    // Tahap 1: peran 'A' atau 'B'. Tahap 2: 'T' = ta'bir sendiri.
    async tambahSetoran(pemilikId, { peran, audio, waktu = new Date() }) {
      const p = ambil(pemilikId);
      const tanggal = hariLokal(p.zona, waktu);
      if (setoran.some((s) => s.pemilik === pemilikId && s.tanggal === tanggal && s.peran === peran)) {
        throw new Ditolak('Setoran untuk peran ini sudah terkirim');
      }
      const s = { id: acak(6), pemilik: pemilikId, tanggal, peran, audio, waktu: waktu.toISOString() };
      setoran.push(s);
      return s;
    },

    // Potongan hari ini untuk orang ini, menurut tanggal lokalnya sendiri.
    async jadwalHari(lihatId, waktu = new Date()) {
      const lihat = ambil(lihatId);
      const tanggal = hariLokal(lihat.zona, waktu);
      const j = jadwal.find((x) => x.tanggal === tanggal);
      if (!j) return { tanggal, jadwal: null, baris: [] };
      const h = hiwar.find((x) => x.id === j.hiwarId);
      // `semua` = seluruh hiwar untuk tampilan "Lihat seluruh hiwar"; `baris` = potongan hari ini.
      return { tanggal, jadwal: j, judul: h?.judul ?? '', baris: h ? h.baris.slice(j.dari - 1, j.sampai) : [], semua: h ? structuredClone(h.baris) : [], sisi: h ? sisiHiwar(h.baris, h.sisi) : {} };
    },

    async daftarJadwal(ustadzId) {
      ustadz(ustadzId);
      return structuredClone(jadwal);
    },

    async jadwalSimpan(ustadzId, { tanggal, tahap = 1, hiwarId, dari = 1, sampai, tema = '', target = '' }) {
      ustadz(ustadzId);
      const h = hiwar.find((x) => x.id === hiwarId);
      if (tahap === 1 && !h) throw new Ditolak('Hiwar tidak ditemukan');
      if (tahap === 2 && !tema.trim()) throw new Ditolak('Tema wajib untuk tahap 2');
      const entri = tahap === 2 ? { tanggal, tahap, tema, target } : { tanggal, tahap, hiwarId, dari, sampai: sampai ?? h.baris.length, tema };
      const i = jadwal.findIndex((x) => x.tanggal === tanggal);
      if (i >= 0) jadwal[i] = entri;
      else jadwal.push(entri);
      if (tahap === 1) h.status = 'diperiksa'; // ustadz sudah melihat hiwar ini di pratinjau sebelum menjadwalkan
      return entri;
    },

    async daftarHiwar() {
      return structuredClone(hiwar);
    },

    // Ubah teks, peran, atau susunan baris. Hiwar yang sudah dijadwalkan (dirujuk entri jadwal mana pun)
    // hanya boleh diubah teks dan perannya: jumlah dan urutan baris tetap, supaya potongan harian
    // dan model bacaan tetap menunjuk baris yang sama. `no` pada tiap baris masukan = nomor baris aslinya.
    // `sisi` (opsional) menetapkan tokoh ke sisi A/B; boleh diubah kapan saja, termasuk setelah dijadwalkan.
    async ubahHiwar(ustadzId, hiwarId, { judul, baris, sisi }) {
      ustadz(ustadzId);
      const h = hiwar.find((x) => x.id === hiwarId);
      if (!h) throw new Ditolak('Hiwar tidak ditemukan');
      const baru = periksaBaris(baris);
      const sisiBaru = periksaSisi(baru, sisi ?? h.sisi);
      if (jadwal.some((j) => j.hiwarId === hiwarId)) {
        const utuh = baru.length === h.baris.length && baris.every((b, i) => b.no === i + 1);
        if (!utuh) throw new Ditolak('Hiwar sudah dijadwalkan: baris tidak bisa ditambah, dihapus, atau dipindah');
      }
      if (judul !== undefined) {
        if (!String(judul).trim()) throw new Ditolak('Judul hiwar wajib diisi');
        h.judul = judul;
      }
      h.baris = baru;
      h.sisi = sisiBaru;
    },

    // Muat pustaka hiwar dari berkas ekstraksi (disimpan di luar git). Hanya menambah hiwar yang belum ada;
    // yang sudah ada (mungkin sudah diedit ustadz) tidak ditimpa. Semua dicek dulu, salah satu rusak = tidak ada yang masuk.
    async muatPustaka(adminId, data) {
      admin(adminId);
      const kode = data?.kode ?? 'aby2a';
      if (!/^[a-z0-9]+$/.test(kode) || !Array.isArray(data?.hiwar) || !data.hiwar.length) throw new Ditolak('Berkas pustaka tidak valid');
      const baru = new Map();
      for (const x of data.hiwar) {
        if (!Number.isInteger(x?.unit) || !Number.isInteger(x?.urutan) || !String(x?.judul ?? '').trim()) throw new Ditolak('Berkas pustaka tidak valid: unit, urutan, atau judul hilang');
        const id = `${kode}-u${x.unit}-${x.urutan}`;
        if (baru.has(id)) throw new Ditolak(`Berkas pustaka tidak valid: ${id} muncul dua kali`);
        baru.set(id, { id, judul: x.judul, unit: x.unit, urutan: x.urutan, halamanBuku: x.halaman_buku ?? null, status: 'belum diperiksa', baris: periksaBaris(x.baris) });
      }
      const ada = new Set(hiwar.map((h) => h.id));
      const tambah = [...baru.values()].filter((h) => !ada.has(h.id));
      hiwar.push(...tambah);
      return { ditambah: tambah.length, dilewati: baru.size - tambah.length };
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

    // Papan: status setor dan rangkaian tiap peserta. Tanpa audio.
    async papan() {
      return pesertaUrut().map((p) => {
        const hari = new Set(setoran.filter((s) => s.pemilik === p.id).map((s) => s.tanggal));
        const hariIni = hariLokal(p.zona, new Date());
        return { id: p.id, nama: p.nama, sudahHariIni: hari.has(hariIni), rangkaian: rangkaian(hari, hariIni) };
      });
    },

    async tambahHiwar(adminId, { judul, baris }) {
      admin(adminId);
      const h = { id: acak(6), judul, baris };
      hiwar.push(h);
      return h;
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

    // Model bacaan satu hari (rekaman ustadz). Semua peserta boleh mendengarnya; bukan setoran pribadi.
    // Menjadwalkan ulang hari itu menghapus model lama, karena potongannya ikut berubah.
    async simpanModel(ustadzId, tanggal, audio) {
      ustadz(ustadzId);
      const j = jadwal.find((x) => x.tanggal === tanggal && x.tahap === 1);
      if (!j) throw new Ditolak('Hari itu belum dijadwalkan');
      j.model = audio;
    },

    async bacaUkuran() {
      return ukuranPotongan;
    },

    // Berlaku untuk jadwal yang dibuat sesudahnya; jadwal yang sudah tersimpan tidak berubah.
    async setUkuran(adminId, n) {
      admin(adminId);
      if (!Number.isInteger(n) || n < 1 || n > 40) throw new Ditolak('Ukuran potongan harus 1 sampai 40 baris');
      ukuranPotongan = n;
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
    // peserta, jam pengingat lokalnya sudah lewat (maks BATAS_TELAT menit), ada potongan hari ini,
    // belum setor, belum diingatkan hari itu, dan punya perangkat berlangganan.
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
        if (!jadwal.some((j) => j.tanggal === tanggal)) continue;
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
