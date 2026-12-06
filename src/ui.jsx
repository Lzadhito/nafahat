import { createContext, useContext, useState } from 'react';
import { Ditolak } from './lib/repo-lokal.js';

// me, refresh (muat ulang data layar), versi (kunci data), rekam (perekam suara bersama), buka (pindah halaman)
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const fmt = (d) => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;

const Svg = ({ children }) => (
  <svg className="size-[1.2em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const IKON = {
  koreksi: <Svg><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Svg>,
  latihan: <Svg><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4" /></Svg>,
  kelas: <Svg><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14a5 5 0 0 1 5 5" /></Svg>,
  lonceng: <Svg><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" /></Svg>,
  admin: <Svg><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></Svg>,
};

// Kepala tiap layar: judul + satu kalimat tentang fungsi layar.
export const Kepala = ({ judul, ket }) => (
  <div className="px-1 mb-1"><h2 className="text-xl font-bold">{judul}</h2><p className="text-sm text-base-content/60">{ket}</p></div>
);

export const Kartu = ({ children, kelas = '' }) => (
  <section className={`card card-border bg-base-100 my-3 ${kelas}`}><div className="card-body gap-2">{children}</div></section>
);

// Kartu langkah bernomor. status: 'aktif' | 'selesai' | 'tunggu'.
export const Langkah = ({ no, judul, status, children }) => (
  <section className={`card card-border bg-base-100 my-3 ${status === 'tunggu' ? 'langkah-tunggu' : status === 'aktif' ? 'border-primary border-2' : ''}`}>
    <div className="card-body gap-2">
      <h3 className="flex items-center gap-2 font-semibold">
        <span className={`badge ${status === 'selesai' ? 'badge-success' : status === 'aktif' ? 'badge-primary' : 'badge-ghost'}`}>{status === 'selesai' ? '✓' : no}</span>{judul}
      </h3>
      {children}
    </div>
  </section>
);

// Pilihan yang bisa dicari. opsi: [{ id, nama, ket?, grup? }]; `kosong` (opsional) = label pilihan tanpa nilai (id null).
// Pencarian mencocokkan nama dan grup tanpa peduli huruf besar, tanda baca, dan spasi ("albaqarah" cocok dengan
// "Al-Baqarah"), atau id yang sama persis (nomor surah).
const rata = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
export function Pilih({ label, opsi, nilai, ubah, kosong, petunjuk = 'Ketik untuk mencari' }) {
  const [buka, setBuka] = useState(false);
  const [q, setQ] = useState('');
  const [sorot, setSorot] = useState(0);
  const terpilih = opsi.find((o) => o.id === nilai);
  const daftar = [
    ...(kosong && !q ? [{ id: null, nama: kosong }] : []),
    ...opsi.filter((o) => String(o.id) === q.trim() || rata(`${o.nama} ${o.grup ?? ''}`).includes(rata(q))),
  ];
  const pilih = (o) => { ubah(o.id); setBuka(false); setQ(''); };
  const tombol = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setBuka(true); setSorot(Math.min(sorot + 1, daftar.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSorot(Math.max(sorot - 1, 0)); }
    else if (e.key === 'Enter' && buka && daftar[sorot]) { e.preventDefault(); pilih(daftar[sorot]); }
    else if (e.key === 'Escape') setBuka(false);
  };
  return (
    <div className="relative">
      <label className="input w-full">
        <svg className="size-4 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input
          role="combobox" aria-expanded={buka} aria-label={label} className="grow"
          placeholder={terpilih?.nama ?? kosong ?? petunjuk}
          value={buka ? q : terpilih?.nama ?? ''}
          onFocus={(e) => { setBuka(true); setQ(''); setSorot(0); e.target.select(); }}
          onBlur={() => setBuka(false)}
          onChange={(e) => { setQ(e.target.value); setSorot(0); setBuka(true); }}
          onKeyDown={tombol}
        />
        <span className="opacity-50" aria-hidden="true">▾</span>
      </label>
      {buka && (
        <ul role="listbox" className="absolute z-20 mt-1 w-full max-h-72 overflow-y-auto rounded-box border border-base-300 bg-base-100 shadow-lg p-1">
          {daftar.length === 0 && <li className="px-3 py-2 text-sm text-base-content/60">Tidak ada yang cocok.</li>}
          {daftar.map((o, i) => (
            <li key={o.id ?? '-'}>
              {o.grup && o.grup !== daftar[i - 1]?.grup && <p className="px-3 pt-2 pb-1 text-xs font-semibold text-base-content/50">{o.grup}</p>}
              <button
                type="button" role="option" aria-selected={o.id === nilai}
                className={`w-full text-left px-3 py-2 rounded-field flex items-baseline justify-between gap-2 ${i === sorot ? 'bg-base-200' : ''} ${o.id === nilai ? 'font-semibold text-primary' : ''}`}
                onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setSorot(i)} onClick={() => pilih(o)}
              >
                <span>{o.nama}</span>{o.ket && <span className="text-xs text-base-content/50">{o.ket}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export const Galat = ({ e }) => (
  <div role="alert" className="alert alert-error alert-soft">{e instanceof Ditolak ? 'Tidak diizinkan.' : e.message}</div>
);

// Menampilkan hasil useData: galat, atau isi lewat fungsi anak setelah data siap.
export const Muat = ({ s, children }) => (s.error ? <Galat e={s.error} /> : s.data ? children(s.data) : null);

export const CatatanUstadz = ({ koreksi }) => koreksi.length > 0 && (
  <Kartu>
    <h3 className="font-semibold">Catatan dari ustadz</h3>
    {koreksi.map((k) => <div key={k.id} className="chat chat-start"><div className="chat-bubble">{k.isi}</div></div>)}
  </Kartu>
);
