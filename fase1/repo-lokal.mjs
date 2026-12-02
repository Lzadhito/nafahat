// Repo data dummy di memori. Antarmukanya dibuat sama dengan yang nanti dipasang ke Supabase:
// semua method async, dan akses audio selalu lewat pemeriksaan bolehDengar (sama seperti RLS).
// Berjalan di Node dan di browser (tanpa modul Node).
import { bolehDengar, hariLokal, menitLokal, mingguKe, pasanganMinggu } from './akses.mjs';
import { rangkaian } from './papan.mjs';

// Pengingat dikirim paling lambat sekian menit setelah jam pengingat (jika penjadwal sempat mati).
const BATAS_TELAT = 120;

export class Ditolak extends Error {
  constructor(pesan = 'Tidak diizinkan') {
    super(pesan);
    this.status = 403;
  }
}

const acak = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, '0')).join('');

export function buatRepo(awal) {
  const orang = new Map(awal.orang.map((o) => [o.id, structuredClone(o)]));
  const setoran = structuredClone(awal.setoran);
  const hiwar = structuredClone(awal.hiwar ?? []);
  const jadwal = structuredClone(awal.jadwal ?? []);
  const koreksi = [];
  const langganan = new Map(); // orangId -> Map(endpoint -> langganan push)
  const terkirim = new Set(); // 'orangId|tanggal': pengingat hari itu sudah terkirim
  const ikhwan = awal.orang
    .filter((o) => o.gender === 'ikhwan' && o.peran.includes('peserta'))
    .map((o) => o.id)
    .sort();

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
  const pasanganDari = (pemilik, tanggal) =>
    pemilik.gender === 'ikhwan' ? pasanganMinggu(ikhwan, mingguKe(tanggal)).get(pemilik.id) ?? null : null;
  const bolehSetoran = (lihat, s) => {
    const pemilik = ambil(s.pemilik);
    return bolehDengar(lihat, pemilik, pasanganDari(pemilik, s.tanggal));
  };

  return {
    async masuk(token) {
      const o = [...orang.values()].find((x) => x.token === token);
      return o ? publik(o) : null;
    },

    async bacaOrang() {
      return [...orang.values()].map(publik);
    },

    async pasanganSaya(lihatId, tanggal) {
      const lihat = ambil(lihatId);
      const id = pasanganDari(lihat, tanggal);
      return id ? publik(ambil(id)) : null;
    },

    // Tabel pasangan satu minggu. Hanya admin; tidak memuat audio.
    async pasanganTabel(adminId, tanggal) {
      admin(adminId);
      const peta = pasanganMinggu(ikhwan, mingguKe(tanggal));
      return [...peta].filter(([a, b]) => a < b).map(([a, b]) => [publik(ambil(a)).nama, publik(ambil(b)).nama]);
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

    async tambahSetoran(pemilikId, { peran, audio, untuk = null, waktu = new Date() }) {
      const p = ambil(pemilikId);
      const tanggal = hariLokal(p.zona, waktu);
      if (setoran.some((s) => s.pemilik === pemilikId && s.tanggal === tanggal && s.peran === peran)) {
        throw new Ditolak('Setoran untuk peran ini sudah terkirim');
      }
      // Tahap 2: 'T' = ta'bir sendiri, 'R' = balasan. Balasan wajib menunjuk setoran 'T' yang boleh didengar pengirimnya.
      if (peran === 'R') {
        const asal = setoran.find((x) => x.id === untuk && x.peran === 'T');
        if (!asal || !bolehSetoran(p, asal) || asal.pemilik === pemilikId) throw new Ditolak('Balasan harus untuk ta\'bir pasangan');
      }
      const s = { id: acak(6), pemilik: pemilikId, tanggal, peran, audio, untuk, waktu: waktu.toISOString() };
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
      return { tanggal, jadwal: j, judul: h?.judul ?? '', baris: h ? h.baris.slice(j.dari - 1, j.sampai) : [] };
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
      return entri;
    },

    async daftarHiwar() {
      return structuredClone(hiwar);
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

    // Koreksi ikut aturan setoran induknya (pemilik, pasangan minggu itu, ustadz).
    async daftarKoreksi(lihatId, setoranId) {
      const lihat = ambil(lihatId);
      const s = setoran.find((x) => x.id === setoranId);
      if (!s || !bolehSetoran(lihat, s)) throw new Ditolak();
      return koreksi.filter((k) => k.setoran === setoranId).map(({ dari, ...k }) => k);
    },

    // Papan: status setor dan rangkaian tiap peserta. Tanpa audio.
    async papan() {
      return ikhwan.concat(awal.orang.filter((o) => o.gender === 'akhwat').map((o) => o.id)).map((id) => {
        const p = ambil(id);
        const hari = new Set(setoran.filter((s) => s.pemilik === id).map((s) => s.tanggal));
        const hariIni = hariLokal(p.zona, new Date());
        return { id, nama: p.nama, sudahHariIni: hari.has(hariIni), rangkaian: rangkaian(hari, hariIni) };
      });
    },

    async tambahHiwar(adminId, { judul, baris }) {
      admin(adminId);
      const h = { id: acak(6), judul, baris };
      hiwar.push(h);
      return h;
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
