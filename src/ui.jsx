import { createContext, useContext } from 'react';
import { Ditolak } from './lib/repo-lokal.js';

// me, refresh (muat ulang data layar), versi (kunci data), rekam (perekam suara bersama)
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

export const peranLain = (p) => (p === 'A' ? 'B' : 'A');
export const fmt = (d) => `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;

const Svg = ({ children }) => (
  <svg className="size-[1.2em]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const IKON = {
  hari: <Svg><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v4" /></Svg>,
  papan: <Svg><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.5" /><path d="M17 14a5 5 0 0 1 5 5" /></Svg>,
  ustadz: <Svg><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Svg>,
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
