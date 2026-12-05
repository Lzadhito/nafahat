import { useState } from 'react';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';

function KartuSetoran({ x, selesai }) {
  const [isi, setIsi] = useState('');
  return (
    <div className="card card-sm bg-base-200 mb-2"><div className="card-body gap-2">
      <b>{x.nama}</b>
      <audio className="w-full" controls src={x.audio} />
      {x.sudahDikoreksi
        ? <span className="badge badge-success">✓ Sudah dikoreksi</span>
        : <>
          <textarea className="textarea w-full" rows={2} value={isi} onChange={(e) => setIsi(e.target.value)} placeholder={`Tulis catatan untuk ${x.nama}`} />
          <button className="btn btn-primary btn-sm self-start" onClick={() => isi.trim() && selesai(x.id, isi.trim())}>Kirim catatan</button>
        </>}
    </div></div>
  );
}

export default function Koreksi() {
  const { me, versi, refresh } = useApp();
  const s = useData(() => repo.antreanUstadz(me.id), [me.id, versi]);

  return (
    <Muat s={s}>{(antrean) => {
      const belum = antrean.filter((x) => !x.sudahDikoreksi);
      const urut = [...belum, ...antrean.filter((x) => x.sudahDikoreksi)];
      return (
        <>
          <Kepala judul="Koreksi" ket={belum.length ? `${belum.length} setoran menunggu catatanmu hari ini.` : 'Tidak ada setoran yang menunggu.'} />
          <Kartu>
            <h3 className="font-semibold">Setoran hari ini</h3>
            {antrean.length
              ? urut.map((x) => <KartuSetoran key={x.id} x={x} selesai={async (id, isi) => { await repo.tambahKoreksi(me.id, id, { isi }); refresh(); }} />)
              : <p className="text-sm text-base-content/60">Belum ada setoran hari ini.</p>}
          </Kartu>
        </>
      );
    }}</Muat>
  );
}
