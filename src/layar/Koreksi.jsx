import { useState } from 'react';
import { tanpaHarakat } from '../lib/arab.js';
import { namaAyat } from '../lib/surah.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';
import Perekam from './Perekam.jsx';

const teks = (kata) => kata.map((k) => k.teks).join(' ');

// Ayat yang dibacakan: teks berharakat (pembanding) dan tanpa harakat (yang dilihat peserta).
function AyatRekaman({ x }) {
  return (
    <div className="flex flex-col">
      <p className="text-sm text-base-content/60">{namaAyat(x.ayat)}</p>
      <p className="text-xs text-base-content/60">Berharakat</p>
      <p className="arab" lang="ar" data-testid="berharakat">{teks(x.kata)}</p>
      <p className="text-xs text-base-content/60">Tanpa harakat (yang dilihat peserta)</p>
      <p className="arab" lang="ar" data-testid="tanpa-harakat">{x.kata.map((k) => tanpaHarakat(k.teks)).join(' ')}</p>
    </div>
  );
}

// Rekaman yang menunggu: pemutar, ayat, lalu catatan teks atau suara.
function BarisRekaman({ x, kirim }) {
  const [isi, setIsi] = useState('');
  return (
    <li className="py-3 flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2"><b>{x.nama}</b><span className="badge badge-warning badge-sm">Menunggu</span></div>
      <audio className="w-full" controls src={x.audio} aria-label={`Rekaman ${x.nama}`} />
      <AyatRekaman x={x} />
      <textarea className="textarea w-full" rows={2} value={isi} onChange={(e) => setIsi(e.target.value)} placeholder={`Tulis catatan untuk ${x.nama}`} aria-label={`Catatan untuk ${x.nama}`} />
      <button className="btn btn-primary btn-sm self-start" disabled={!isi.trim()} onClick={() => kirim(x.id, { isi })}>Kirim catatan</button>
      <p className="text-xs text-base-content/60">Atau rekam catatan suara (isi tulisan di atas ikut terkirim bila ada):</p>
      <Perekam milik={x.id} labelKirim="Kirim catatan suara" kirim={(url) => kirim(x.id, { isi, audio: url })} />
    </li>
  );
}

// Rekaman yang sudah dikoreksi: satu baris; catatan, pemutar, dan ayat dimuat saat dibuka.
function BarisSelesai({ x }) {
  const { me } = useApp();
  const [buka, setBuka] = useState(false);
  const s = useData(() => (buka ? repo.daftarKoreksi(me.id, x.id) : Promise.resolve([])), [buka, x.id]);
  return (
    <li className="py-2">
      <button className="w-full flex items-center gap-2 text-left" aria-expanded={buka} onClick={() => setBuka(!buka)}>
        <span className="text-success">✓</span><span className="flex-1">{x.nama}</span>
        <span className="text-xs text-base-content/60">{buka ? 'Tutup' : 'Lihat'}</span>
      </button>
      {buka && (
        <div className="mt-2 flex flex-col gap-2">
          <audio className="w-full" controls src={x.audio} aria-label={`Rekaman ${x.nama}`} />
          <AyatRekaman x={x} />
          {s.data?.map((k) => (
            <div key={k.id} className="chat chat-start"><div className="chat-bubble flex flex-col gap-2">
              {k.isi && <span>{k.isi}</span>}
              {k.audio && <audio className="w-full min-w-48" controls src={k.audio} aria-label="Catatan suara" />}
            </div></div>
          ))}
        </div>
      )}
    </li>
  );
}

// Antrean mingguan: rekaman peserta pada minggu kelas yang berjalan.
export default function Koreksi() {
  const { me, versi, refresh, buka } = useApp();
  const s = useData(() => repo.antreanUstadz(me.id), [me.id, versi]);

  return (
    <Muat s={s}>{(antrean) => {
      const belum = antrean.filter((x) => !x.sudahDikoreksi);
      const selesai = antrean.filter((x) => x.sudahDikoreksi);
      const kirim = async (id, isi) => { await repo.tambahKoreksi(me.id, id, isi); refresh(); };
      return (
        <>
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0"><Kepala judul="Koreksi" ket={!antrean.length ? 'Belum ada rekaman minggu ini.' : belum.length ? `${selesai.length} dari ${antrean.length} rekaman minggu ini sudah dikoreksi.` : `Semua ${antrean.length} rekaman minggu ini sudah dikoreksi.`} /></div>
            <button className="btn btn-primary btn-sm mt-1" onClick={() => buka('pekan')}>+ Materi minggu ini</button>
          </div>
          {antrean.length > 0 && <progress className="progress progress-success w-full mt-2" value={selesai.length} max={antrean.length} aria-label="Kemajuan koreksi minggu ini" />}
          {belum.length > 0 && (
            <Kartu>
              <h3 className="font-semibold">Menunggu catatan ({belum.length})</h3>
              <ul className="divide-y divide-base-300">{belum.map((x) => <BarisRekaman key={x.id} x={x} kirim={kirim} />)}</ul>
            </Kartu>
          )}
          {selesai.length > 0 && (
            <Kartu>
              <h3 className="font-semibold">Sudah dikoreksi ({selesai.length})</h3>
              <ul className="divide-y divide-base-300">{selesai.map((x) => <BarisSelesai key={x.id} x={x} />)}</ul>
            </Kartu>
          )}
          {!antrean.length && <Kartu><p className="text-sm text-base-content/60">Rekaman peserta minggu ini akan muncul di sini.</p></Kartu>}
        </>
      );
    }}</Muat>
  );
}
