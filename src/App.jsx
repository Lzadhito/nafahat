import { useCallback, useEffect, useState } from 'react';
import { dummy } from './lib/seed.js';
import { repo } from './repo.js';
import { Ctx, Galat, IKON, useApp } from './ui.jsx';
import { useData } from './useData.js';
import { useRekam } from './useRekam.js';
import Atur from './layar/Atur.jsx';
import Kelas from './layar/Kelas.jsx';
import Koreksi from './layar/Koreksi.jsx';
import Latihan from './layar/Latihan.jsx';
import Pengingat from './layar/Pengingat.jsx';
import PekanUstadz from './layar/PekanUstadz.jsx';
import Sumber from './layar/Sumber.jsx';

// Menu bawah per peran; tab pertama adalah halaman pembuka (ustadz langsung ke Koreksi).
// `sumber` tidak ada di menu; dibuka dari tautan kaki halaman, bisa oleh semua peran.
// `pekan` (form materi minggu ini, ustadz) juga di luar menu; dibuka dari tombol di Koreksi, menu Koreksi tetap menyala.
const LAYAR = { koreksi: Koreksi, pekan: PekanUstadz, latihan: Latihan, kelas: Kelas, admin: Atur, sumber: Sumber };
const tabsFor = (o) => [
  ...(o.peran.includes('ustadz') ? [['koreksi', 'Koreksi']] : []),
  ...(o.peran.includes('peserta') ? [['latihan', 'Latihan']] : []),
  ['kelas', 'Kelas'],
  ...(o.peran.includes('admin') ? [['admin', 'Atur']] : []),
];

const params = new URL(location.href).searchParams;

export default function App() {
  const [token, setToken] = useState(params.get('t') ?? '');
  const [me, setMe] = useState(null);
  const [galat, setGalat] = useState(null);

  useEffect(() => {
    let aktif = true;
    if (!token) { setMe(null); setGalat(new Error('Tautan tidak dikenal.')); return; }
    repo.masuk(token).then((o) => {
      if (!aktif) return;
      if (!o) { setMe(null); setGalat(new Error('Tautan tidak dikenal.')); return; }
      setGalat(null);
      setMe(o);
    });
    return () => { aktif = false; };
  }, [token]);

  return (
    <>
      {me
        ? <Layar key={me.id} me={me} />
        : <><Atas /><main className="max-w-xl mx-auto p-4">{galat && <Galat e={galat} />}</main></>}
      <div className="fixed inset-x-0 bg-amber-100 text-xs px-3 py-1 flex items-center justify-center gap-2" style={{ bottom: me ? 'calc(4rem + env(safe-area-inset-bottom))' : 0 }}>
        <span>Mode demo · masuk sebagai</span>
        <select className="select select-xs w-auto" aria-label="Masuk sebagai (demo)" value={token} onChange={(e) => setToken(e.target.value)}>
          <option value="" disabled>Pilih</option>
          {dummy.orang.map((o) => <option key={o.token} value={o.token}>{o.nama}</option>)}
        </select>
      </div>
    </>
  );
}

const Atas = ({ children }) => (
  <header className="sticky top-0 z-30 bg-base-100 shadow-sm px-4 py-3">
    <div className="max-w-xl mx-auto flex items-center gap-1">
      <div className="flex-1 min-w-0">
        <h1 className="text-lg font-bold leading-tight">Nafahat</h1>
        <p className="text-sm text-base-content/60">Belajar bahasa Arab perlahan.</p>
      </div>
      {children}
    </div>
  </header>
);

// Jumlah rekaman minggu ini yang belum dikoreksi, untuk lencana di menu Koreksi.
// Dimuat ulang tiap pindah halaman, supaya rekaman yang baru masuk ikut terhitung.
function JumlahAntrean({ tab }) {
  const { me, versi } = useApp();
  const s = useData(() => repo.antreanUstadz(me.id), [me.id, versi, tab]);
  const belum = s.data?.filter((x) => !x.sudahDikoreksi).length ?? 0;
  return belum > 0 && <span className="badge badge-primary badge-xs absolute -top-1 left-1/2 ml-1" aria-label={`${belum} menunggu koreksi`}>{belum}</span>;
}

// Dipasang ulang (key) tiap ganti orang, supaya rekaman dan data layar mulai bersih.
function Layar({ me }) {
  const [versi, setVersi] = useState(0);
  const refresh = useCallback(() => setVersi((v) => v + 1), []);
  const rekam = useRekam();
  const tabs = tabsFor(me);
  // Halaman pertama = tugas utama perannya; `?tab=` boleh memilih halaman lain yang ada di menunya.
  const [tab, setTab] = useState(() => {
    const minta = params.get('tab');
    return minta === 'sumber' || (minta === 'pekan' && me.peran.includes('ustadz')) || tabs.some(([k]) => k === minta) ? minta : tabs[0][0];
  });
  const Isi = LAYAR[tab];
  const aktif = (k) => k === tab || (k === 'koreksi' && tab === 'pekan');
  const buka = (k) => { setTab(k); scrollTo(0, 0); };

  return (
    <Ctx.Provider value={{ me, versi, refresh, rekam, buka }}>
      <Atas>{me.peran.includes('peserta') && <Pengingat />}</Atas>
      <main className="max-w-xl mx-auto p-4 pb-32">
        {tab === 'pekan' && <button className="btn btn-ghost btn-sm -ml-2 mb-2" onClick={() => buka('koreksi')}>← Kembali ke Koreksi</button>}
        <Isi />
        <p className="text-center text-xs mt-8"><button className="link" onClick={() => buka('sumber')}>Sumber data dan lisensi</button></p>
      </main>
      <nav className="dock dock-md" aria-label="Menu utama">
        {tabs.map(([k, l]) => (
          <button key={k} className={`relative ${aktif(k) ? 'dock-active' : ''}`} aria-current={aktif(k) ? 'page' : undefined} onClick={() => buka(k)}>
            {IKON[k]}<span className="dock-label">{l}</span>
            {k === 'koreksi' && <JumlahAntrean tab={tab} />}
          </button>
        ))}
      </nav>
    </Ctx.Provider>
  );
}
