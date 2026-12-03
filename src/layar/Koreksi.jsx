import { useState } from 'react';
import { hariLokal } from '../lib/akses.js';
import { rencanaJadwal } from '../lib/jadwal.js';
import { repo } from '../repo.js';
import { BATAS_DETIK } from '../useRekam.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, fmt, useApp } from '../ui.jsx';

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

// Jadwal satu minggu: hiwar per hari (potongan berikutnya) atau ta'bir (satu tema per baris).
function FormJadwal({ hariIni, hiwar, jadwal, simpan }) {
  const [tahap, setTahap] = useState('1');
  const kirim = async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = Object.fromEntries(new FormData(form));
    try {
      const totalBaris = hiwar.find((h) => h.id === f.hiwarId)?.baris.length;
      await simpan(rencanaJadwal({ tanggal: f.tanggal, tahap: Number(f.tahap), hiwarId: f.hiwarId, totalBaris, dari: Number(f.dari), ukuran: Number(f.ukuran), jumlahHari: Number(f.jumlahHari), tema: f.tema, target: f.target }));
      form.reset();
      setTahap('1');
    } catch (err) { alert(err.message); }
  };
  return (
    <>
      <form onSubmit={kirim}>
        <div role="tablist" className="tabs tabs-box mb-2">
          <label className="tab flex-1"><input type="radio" name="tahap" value="1" checked={tahap === '1'} onChange={() => setTahap('1')} />Hiwar (dialog)</label>
          <label className="tab flex-1"><input type="radio" name="tahap" value="2" checked={tahap === '2'} onChange={() => setTahap('2')} />Ta'bir (bebas)</label>
        </div>
        <fieldset className="fieldset"><legend className="fieldset-legend">{tahap === '1' ? 'Mulai dari tanggal' : 'Hari pertama'}</legend><input className="input w-full" type="date" name="tanggal" defaultValue={hariIni} required /></fieldset>
        <div className={tahap === '1' ? '' : 'hidden'}>
          <fieldset className="fieldset"><legend className="fieldset-legend">Hiwar</legend>
            <select className="select w-full" name="hiwarId">{hiwar.map((h) => <option key={h.id} value={h.id}>{h.judul}</option>)}</select></fieldset>
          <div className="grid grid-cols-3 gap-2">
            <fieldset className="fieldset"><legend className="fieldset-legend">Dari baris</legend><input className="input w-full" type="number" name="dari" defaultValue={1} min="1" /></fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend">Baris per hari</legend><input className="input w-full" type="number" name="ukuran" defaultValue={8} min="1" /></fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend">Jumlah hari</legend><input className="input w-full" type="number" name="jumlahHari" defaultValue={1} min="1" max="7" /></fieldset>
          </div>
          <p className="text-xs text-base-content/60">8 baris = 4 pasang tanya-jawab. Hari berikutnya mengambil potongan setelahnya.</p>
        </div>
        <div className={tahap === '2' ? '' : 'hidden'}>
          <fieldset className="fieldset"><legend className="fieldset-legend">Tema, satu baris per hari (maks 7)</legend>
            <textarea className="textarea w-full" name="tema" rows={3} /></fieldset>
          <fieldset className="fieldset"><legend className="fieldset-legend">Target struktur (opsional)</legend><input className="input w-full" name="target" placeholder="mis. pakai fi'il madhi" /></fieldset>
        </div>
        <button className="btn btn-primary mt-2">Simpan jadwal</button>
      </form>
      <p className="text-sm text-base-content/60">Sudah terjadwal:</p>
      <div className="flex flex-wrap gap-1">
        {jadwal.length ? jadwal.map((j) => <span key={j.tanggal} className="badge badge-outline">{j.tanggal} · {j.tahap === 2 ? "ta'bir" : `hiwar ${j.dari}–${j.sampai}`}{j.model ? ' · model ✓' : ''}</span>) : <span className="text-sm">–</span>}
      </div>
    </>
  );
}

// Model bacaan untuk satu hari terjadwal: rekam, dengarkan, simpan.
function FormModel({ jadwal, simpan }) {
  const { rekam } = useApp();
  const hari = jadwal.filter((j) => j.tahap === 1);
  const [pilih, setPilih] = useState('');
  const tgl = hari.some((j) => j.tanggal === pilih) ? pilih : hari[0]?.tanggal ?? '';
  const simpanModel = async () => {
    try {
      await simpan(tgl, rekam.url);
      rekam.ulang();
    } catch (err) { alert(err.message); }
  };
  let isi;
  if (!hari.length) isi = <p className="text-sm text-base-content/60">Jadwalkan hiwar dulu, lalu rekam modelnya di sini.</p>;
  else if (rekam.status === 'merekam') isi = <><p><span className="badge badge-error animate-pulse">Merekam</span> <span className="font-mono">{fmt(rekam.detik)}</span> / {fmt(BATAS_DETIK)}</p>
    <button className="btn btn-primary btn-lg" onClick={rekam.berhenti}>Berhenti</button></>;
  else if (rekam.status === 'selesai') isi = <><p>Dengarkan dulu sebelum disimpan:</p><audio className="w-full" controls src={rekam.url} />
    <div className="join"><button className="btn btn-primary join-item" onClick={simpanModel}>Simpan model</button><button className="btn btn-outline join-item" onClick={rekam.ulang}>Rekam ulang</button></div></>;
  else isi = <button className="btn btn-primary btn-lg" onClick={() => rekam.mulai('model')}>Mulai rekam model</button>;
  return (
    <>
      {hari.length > 0 && (
        <fieldset className="fieldset"><legend className="fieldset-legend">Untuk hari</legend>
          <select className="select w-full" value={tgl} onChange={(e) => setPilih(e.target.value)}>
            {hari.map((j) => <option key={j.tanggal} value={j.tanggal}>{j.tanggal} · hiwar {j.dari}–{j.sampai}</option>)}
          </select></fieldset>
      )}
      {isi}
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
            <FormJadwal hariIni={hariLokal(me.zona, new Date())} hiwar={hiwar} jadwal={jadwal} simpan={async (daftar) => {
              for (const j of daftar) await repo.jadwalSimpan(me.id, j);
              refresh();
            }} />
          </Kartu>
          <Kartu>
            <h3 className="font-semibold">Rekam model bacaan</h3>
            <FormModel jadwal={jadwal} simpan={async (tanggal, audio) => { await repo.simpanModel(me.id, tanggal, audio); refresh(); }} />
          </Kartu>
        </>
      );
    }}</Muat>
  );
}
