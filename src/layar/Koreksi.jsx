import { useState } from 'react';
import { hariLokal } from '../lib/akses.js';
import { rencanaJadwal } from '../lib/jadwal.js';
import { repo } from '../repo.js';
import { BATAS_DETIK } from '../useRekam.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, fmt, useApp } from '../ui.jsx';
import PratinjauHiwar from './PratinjauHiwar.jsx';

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
// Untuk hiwar, ustadz memilih dari pustaka, memeriksa dan menyunting pratinjau, lalu menyimpan: hiwar
// (draf) disimpan dulu, baru jadwalnya. Berganti hiwar atau tidak menyimpan membuang draf.
function FormJadwal({ hariIni, hiwar, jadwal, ukuran, simpan, ubah }) {
  const [tahap, setTahap] = useState('1');
  const [tanggal, setTanggal] = useState(hariIni);
  const [pilih, setPilih] = useState('');
  const [dari, setDari] = useState('1');
  const [hari, setHari] = useState('1');
  const [tema, setTema] = useState('');
  const [target, setTarget] = useState('');
  const [draf, setDraf] = useState(null);

  const urut = [...hiwar].sort((a, b) => (a.unit ?? 99) - (b.unit ?? 99) || (a.urutan ?? 0) - (b.urutan ?? 0));
  const h = urut.find((x) => x.id === pilih) ?? urut[0];
  const terkunci = !!h && jadwal.some((j) => j.hiwarId === h.id);
  const d = draf ?? { baris: h?.baris ?? [], atur: h?.sisi ?? {} };
  const label = (x) => `${x.judul}${x.halamanBuku ? ` · hal. ${x.halamanBuku}` : ''}${x.status ? ` · ${x.status}` : ''}`;

  let rencana = [];
  let galat = '';
  if (tahap === '1' && h) {
    try {
      rencana = rencanaJadwal({ tanggal, tahap: 1, hiwarId: h.id, totalBaris: d.baris.length, dari: Number(dari), ukuran, jumlahHari: Number(hari) });
    } catch (err) { galat = err.message; }
  }

  const kirim = async (e) => {
    e.preventDefault();
    try {
      if (tahap === '2') {
        await simpan(rencanaJadwal({ tanggal, tahap: 2, tema, target }));
      } else {
        if (galat) throw new Error(galat);
        await ubah(h.id, { baris: d.baris, sisi: d.atur });
        await simpan(rencana);
      }
      setTahap('1'); setDraf(null); setDari('1'); setHari('1'); setTema(''); setTarget('');
    } catch (err) { alert(err.message); }
  };

  const unit = [...new Set(urut.map((x) => x.unit ?? 0))];
  return (
    <>
      <form onSubmit={kirim}>
        <div role="tablist" className="tabs tabs-box mb-2">
          <label className="tab flex-1"><input type="radio" name="tahap" value="1" checked={tahap === '1'} onChange={() => setTahap('1')} />Hiwar (dialog)</label>
          <label className="tab flex-1"><input type="radio" name="tahap" value="2" checked={tahap === '2'} onChange={() => setTahap('2')} />Ta'bir (bebas)</label>
        </div>
        <fieldset className="fieldset"><legend className="fieldset-legend">{tahap === '1' ? 'Mulai dari tanggal' : 'Hari pertama'}</legend><input className="input w-full" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required /></fieldset>
        {tahap === '1' && !h && <p className="text-sm text-base-content/60">Belum ada hiwar. Admin bisa memuat pustaka di layar Atur.</p>}
        {tahap === '1' && h && (
          <>
            <fieldset className="fieldset"><legend className="fieldset-legend">Hiwar</legend>
              <select className="select w-full" aria-label="Pilih hiwar" value={h.id} onChange={(e) => { setPilih(e.target.value); setDraf(null); setDari('1'); }}>
                {unit.map((u) => (
                  <optgroup key={u} label={u ? `Unit ${u}` : 'Lainnya'}>
                    {urut.filter((x) => (x.unit ?? 0) === u).map((x) => <option key={x.id} value={x.id}>{label(x)}</option>)}
                  </optgroup>
                ))}
              </select></fieldset>
            <div className="grid grid-cols-2 gap-2">
              <fieldset className="fieldset"><legend className="fieldset-legend">Dari baris</legend><input className="input w-full" type="number" value={dari} onChange={(e) => setDari(e.target.value)} min="1" /></fieldset>
              <fieldset className="fieldset"><legend className="fieldset-legend">Jumlah hari</legend><input className="input w-full" type="number" value={hari} onChange={(e) => setHari(e.target.value)} min="1" max="7" /></fieldset>
            </div>
            <p className="text-xs text-base-content/60">Tiap hari {ukuran} baris (diatur admin di layar Atur). Hari berikutnya mengambil potongan setelahnya.</p>
            <PratinjauHiwar key={h.id} baris={d.baris} atur={d.atur} terkunci={terkunci} rencana={rencana} galat={galat}
              ubahBaris={(fn) => setDraf({ ...d, baris: fn(d.baris) })}
              ubahSisi={(t, x) => setDraf({ ...d, atur: { ...d.atur, [t]: x } })} />
          </>
        )}
        {tahap === '2' && (
          <>
            <fieldset className="fieldset"><legend className="fieldset-legend">Tema, satu baris per hari (maks 7)</legend>
              <textarea className="textarea w-full" rows={3} value={tema} onChange={(e) => setTema(e.target.value)} /></fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend">Target struktur (opsional)</legend><input className="input w-full" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="mis. pakai fi'il madhi" /></fieldset>
          </>
        )}
        <button className="btn btn-primary mt-2" disabled={tahap === '1' && !h}>Simpan jadwal</button>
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
    ukuran: await repo.bacaUkuran(),
  }), [me.id, versi]);

  return (
    <Muat s={s}>{({ antrean, jadwal, hiwar, ukuran }) => {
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
            <FormJadwal hariIni={hariLokal(me.zona, new Date())} hiwar={hiwar} jadwal={jadwal} ukuran={ukuran} ubah={(id, data) => repo.ubahHiwar(me.id, id, data)} simpan={async (daftar) => {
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
