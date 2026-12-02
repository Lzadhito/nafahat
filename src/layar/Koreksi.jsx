import { useState } from 'react';
import { hariLokal } from '../lib/akses.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';

function KartuSetoran({ x, selesai }) {
  const [isi, setIsi] = useState('');
  return (
    <div className="card card-sm bg-base-200 mb-2"><div className="card-body gap-2">
      <div className="flex items-center justify-between"><b>{x.nama}</b><span className="text-sm text-base-content/60">bagian {x.peran}</span></div>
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

function FormJadwal({ hariIni, hiwar, jadwal, simpan }) {
  const [tahap, setTahap] = useState('1');
  const kirim = async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = Object.fromEntries(new FormData(form));
    await simpan({ tanggal: f.tanggal, tahap: Number(f.tahap), hiwarId: f.hiwarId, dari: Number(f.dari), sampai: Number(f.sampai) || undefined, tema: f.tema, target: f.target });
    form.reset();
    setTahap('1');
  };
  return (
    <>
      <form onSubmit={kirim}>
        <div role="tablist" className="tabs tabs-box mb-2">
          <label className="tab flex-1"><input type="radio" name="tahap" value="1" checked={tahap === '1'} onChange={() => setTahap('1')} />Hiwar (dialog)</label>
          <label className="tab flex-1"><input type="radio" name="tahap" value="2" checked={tahap === '2'} onChange={() => setTahap('2')} />Ta'bir (bebas)</label>
        </div>
        <fieldset className="fieldset"><legend className="fieldset-legend">Tanggal</legend><input className="input w-full" type="date" name="tanggal" defaultValue={hariIni} required /></fieldset>
        <div className={tahap === '1' ? '' : 'hidden'}>
          <fieldset className="fieldset"><legend className="fieldset-legend">Hiwar</legend>
            <select className="select w-full" name="hiwarId">{hiwar.map((h) => <option key={h.id} value={h.id}>{h.judul}</option>)}</select></fieldset>
          <div className="grid grid-cols-2 gap-2">
            <fieldset className="fieldset"><legend className="fieldset-legend">Dari baris</legend><input className="input w-full" type="number" name="dari" defaultValue={1} min="1" /></fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend">Sampai baris</legend><input className="input w-full" type="number" name="sampai" min="1" /></fieldset>
          </div>
        </div>
        <div className={tahap === '2' ? '' : 'hidden'}>
          <fieldset className="fieldset"><legend className="fieldset-legend">Tema</legend><input className="input w-full" name="tema" /></fieldset>
          <fieldset className="fieldset"><legend className="fieldset-legend">Target struktur (opsional)</legend><input className="input w-full" name="target" placeholder="mis. pakai fi'il madhi" /></fieldset>
        </div>
        <button className="btn btn-primary mt-2">Simpan jadwal</button>
      </form>
      <p className="text-sm text-base-content/60">Sudah terjadwal:</p>
      <div className="flex flex-wrap gap-1">
        {jadwal.length ? jadwal.map((j) => <span key={j.tanggal} className="badge badge-outline">{j.tanggal} · {j.tahap === 2 ? "ta'bir" : 'hiwar'}</span>) : <span className="text-sm">–</span>}
      </div>
    </>
  );
}

export default function Koreksi() {
  const { me, versi, refresh } = useApp();
  const s = useData(async () => ({
    antrean: await repo.antreanUstadz(me.id),
    jadwal: await repo.daftarJadwal(me.id),
    hiwar: await repo.daftarHiwar(),
  }), [me.id, versi]);

  return (
    <Muat s={s}>{({ antrean, jadwal, hiwar }) => {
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
          <Kartu>
            <h3 className="font-semibold">Atur latihan berikutnya</h3>
            <FormJadwal hariIni={hariLokal(me.zona, new Date())} hiwar={hiwar} jadwal={jadwal} simpan={async (j) => { await repo.jadwalSimpan(me.id, j); refresh(); }} />
          </Kartu>
        </>
      );
    }}</Muat>
  );
}
