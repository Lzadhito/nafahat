import { useCallback, useEffect, useState } from 'react';
import { dummy } from './lib/seed.js';
import { repo } from './repo.js';
import { Ctx, Galat, IKON } from './ui.jsx';
import { useRekam } from './useRekam.js';
import Atur from './layar/Atur.jsx';
import Kelas from './layar/Kelas.jsx';
import Koreksi from './layar/Koreksi.jsx';
import Latihan from './layar/Latihan.jsx';
import Sumber from './layar/Sumber.jsx';

// `sumber` tidak ada di menu bawah; dibuka dari tautan di kaki halaman, bisa oleh semua peran.
const LAYAR = { hari: Latihan, papan: Kelas, ustadz: Koreksi, admin: Atur, sumber: Sumber };
const tabsFor = (o) => [
  ...(o.peran.includes('peserta') ? [['hari', 'Latihan']] : []),
  ['papan', 'Kelas'],
  ...(o.peran.includes('ustadz') ? [['ustadz', 'Koreksi']] : []),
  ...(o.peran.includes('admin') ? [['admin', 'Atur']] : []),
];

const params = new URL(location.href).searchParams;

export default function App() {
  const [token, setToken] = useState(params.get('t') ?? '');
  const [me, setMe] = useState(null);
  const [galat, setGalat] = useState(null);
  const [tab, setTab] = useState(null);

  useEffect(() => {
    let aktif = true;
    if (!token) { setMe(null); setGalat(new Error('Tautan tidak dikenal.')); return; }
    repo.masuk(token).then((o) => {
      if (!aktif) return;
      if (!o) { setMe(null); setGalat(new Error('Tautan tidak dikenal.')); return; }
      const tabs = tabsFor(o);
      const minta = params.get('tab');
      setGalat(null);
      setMe(o);
      setTab(minta && tabs.some(([k]) => k === minta) ? minta : tabs[0][0]);
    });
    return () => { aktif = false; };
  }, [token]);

  return (
    <>
      <header className="bg-base-100 shadow-sm px-4 py-3">
        <div className="max-w-xl mx-auto">
          <h1 className="text-lg font-bold leading-tight">Belajar Islam Perlahan</h1>
          <p className="text-sm text-base-content/60">Memahami Al-Qur'an perlahan, kata demi kata.</p>
        </div>
      </header>
      <main className="max-w-xl mx-auto p-4 pb-44">
        {galat && <Galat e={galat} />}
        {me && <Layar key={me.id} me={me} tab={tab} setTab={setTab} />}
        {me && <p className="text-center text-xs mt-6"><button className="link" onClick={() => setTab('sumber')}>Sumber data dan lisensi</button></p>}
      </main>
      <div className="fixed inset-x-0 bottom-16 bg-amber-100 text-xs px-3 py-1 flex items-center justify-center gap-2" style={{ bottom: 'calc(4rem + env(safe-area-inset-bottom))' }}>
        <span>Mode demo · masuk sebagai</span>
        <select className="select select-xs w-auto" aria-label="Masuk sebagai (demo)" value={token} onChange={(e) => setToken(e.target.value)}>
          <option value="" disabled>Pilih</option>
          {dummy.orang.map((o) => <option key={o.token} value={o.token}>{o.nama}</option>)}
        </select>
      </div>
      {me && (
        <nav className="dock dock-md" aria-label="Menu utama">
          {tabsFor(me).map(([k, l]) => (
            <button key={k} className={k === tab ? 'dock-active' : ''} aria-current={k === tab ? 'page' : undefined} onClick={() => setTab(k)}>
              {IKON[k]}<span className="dock-label">{l}</span>
            </button>
          ))}
        </nav>
      )}
    </>
  );
}

// Dipasang ulang (key) tiap ganti orang, supaya rekaman dan data layar mulai bersih.
function Layar({ me, tab }) {
  const [versi, setVersi] = useState(0);
  const refresh = useCallback(() => setVersi((v) => v + 1), []);
  const rekam = useRekam();
  const Isi = LAYAR[tab];
  return <Ctx.Provider value={{ me, versi, refresh, rekam }}>{Isi && <Isi />}</Ctx.Provider>;
}
