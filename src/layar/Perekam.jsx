import { useState } from 'react';
import { BATAS_DETIK } from '../useRekam.js';
import { fmt, Galat, useApp } from '../ui.jsx';

// Satu perekam suara bersama (rekam -> dengar -> rekam ulang -> kirim). `milik` membedakan beberapa perekam di satu layar,
// karena hanya satu rekaman bisa berjalan. `kirim(url)` mengirim rekaman; bila berhasil rekaman dibersihkan.
export default function Perekam({ milik, labelKirim, kirim }) {
  const { rekam } = useApp();
  const [galat, setGalat] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const aktif = rekam.milik === milik && rekam.status !== 'idle';
  const lain = rekam.status !== 'idle' && !aktif;

  const kirimIni = async () => {
    setSibuk(true); setGalat(null);
    try { await kirim(rekam.url); rekam.ulang(); } catch (e) { setGalat(e); } finally { setSibuk(false); }
  };

  return (
    <div className="flex flex-col gap-2">
      {rekam.galat && !aktif && <div role="alert" className="alert alert-error alert-soft text-sm">{rekam.galat}</div>}
      {!aktif && (
        <>
          <button className="btn btn-primary self-start" disabled={lain} onClick={() => rekam.mulai('rekam', milik)}>● Mulai rekam</button>
          {lain && <p className="text-xs text-base-content/60">Selesaikan rekaman lain dulu.</p>}
          <p className="text-xs text-base-content/60">Paling lama {fmt(BATAS_DETIK)} menit; berhenti sendiri.</p>
        </>
      )}
      {aktif && rekam.status === 'merekam' && (
        <div className="flex items-center gap-3" role="status">
          <span className="text-error animate-pulse" aria-hidden="true">●</span>
          <span>Merekam {fmt(rekam.detik)} / {fmt(BATAS_DETIK)}</span>
          <button className="btn btn-error btn-sm ml-auto" onClick={rekam.berhenti}>■ Berhenti</button>
        </div>
      )}
      {aktif && rekam.status === 'selesai' && (
        <>
          <audio className="w-full" controls src={rekam.url} />
          <div className="flex gap-2">
            <button className="btn btn-primary" disabled={sibuk} onClick={kirimIni}>{labelKirim}</button>
            <button className="btn btn-ghost" disabled={sibuk} onClick={rekam.ulang}>Rekam ulang</button>
          </div>
        </>
      )}
      {galat && <Galat e={galat} />}
    </div>
  );
}
