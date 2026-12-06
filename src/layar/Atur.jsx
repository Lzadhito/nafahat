import { useState } from 'react';
import { NAMA_HARI } from '../lib/pekan.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';

// Isian satu orang, dipakai untuk tambah (tanpa awal) dan ubah (dengan awal).
function FormOrang({ awal, simpan, label }) {
  const peran = awal?.peran ?? ['peserta'];
  const kirim = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await simpan({ nama: f.get('nama'), peran: f.getAll('peran'), gender: f.get('gender'), zona: f.get('zona') });
      if (!awal) e.target.reset();
    } catch (err) { alert(err.message); }
  };
  return (
    <form onSubmit={kirim} className="flex flex-col gap-1">
      <fieldset className="fieldset"><legend className="fieldset-legend">Nama</legend>
        <input className="input w-full" name="nama" required defaultValue={awal?.nama ?? ''} /></fieldset>
      <div className="flex gap-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="checkbox checkbox-sm" name="peran" value="peserta" defaultChecked={peran.includes('peserta')} />Peserta</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="checkbox checkbox-sm" name="peran" value="admin" defaultChecked={peran.includes('admin')} />Admin</label>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <fieldset className="fieldset"><legend className="fieldset-legend">Ikhwan / akhwat</legend>
          <select className="select w-full" name="gender" defaultValue={awal?.gender ?? 'ikhwan'}>
            <option value="ikhwan">Ikhwan</option>
            <option value="akhwat">Akhwat</option>
          </select></fieldset>
        <fieldset className="fieldset"><legend className="fieldset-legend">Zona waktu</legend>
          <input className="input w-full" name="zona" list="zona-daftar" required defaultValue={awal?.zona ?? 'Asia/Jakarta'} />
          <datalist id="zona-daftar"><option value="Asia/Jakarta" /><option value="Asia/Makassar" /><option value="Asia/Jayapura" /><option value="Asia/Seoul" /></datalist>
        </fieldset>
      </div>
      <button className="btn btn-primary btn-sm self-start">{label}</button>
    </form>
  );
}

// Admin: tanpa akses audio.
export default function Atur() {
  const { me, versi, refresh } = useApp();
  const [tautan, setTautan] = useState('');
  const s = useData(async () => ({ orang: await repo.bacaOrang(), kelas: await repo.bacaKelas() }), [me.id, versi]);

  const ubahJam = async (id, jam) => {
    try { await repo.setJam(me.id, id, jam); } catch (e) { alert(e.message); }
  };
  const ulangToken = async (id) => {
    const token = await repo.buatUlangToken(me.id, id);
    setTautan(`Tautan baru: ${location.origin}${location.pathname}?t=${token}`);
  };
  const tambahOrang = async (data) => {
    const token = await repo.tambahOrang(me.id, data);
    setTautan(`Tautan pribadi ${data.nama}: ${location.origin}${location.pathname}?t=${token}`);
    refresh();
  };
  const ubahOrang = async (id, data) => {
    await repo.ubahOrang(me.id, id, data);
    refresh();
  };

  const simpanKelas = async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    try {
      await repo.setKelas(me.id, { hari: Number(f.get('hari')), jam: f.get('jam'), zona: f.get('zona') });
      refresh();
    } catch (err) { alert(err.message); }
  };

  return (
    <Muat s={s}>{({ orang, kelas }) => (
      <>
        <Kepala judul="Atur" ket="Peserta, jam pengingat, dan jadwal kelas." />
        <Kartu>
          <h3 className="font-semibold">Peserta</h3>
          <div className="divide-y divide-base-200">
            {orang.map((o) => (
              <div key={o.id} className="py-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2"><b>{o.nama}</b><span className="badge badge-ghost badge-sm">{o.peran.join(', ')} · {o.zona}</span></div>
                {o.peran.includes('peserta') && (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="text-sm text-base-content/60 flex items-center gap-2">Pengingat <input type="time" aria-label={`Jam pengingat ${o.nama}`} defaultValue={o.jam ?? ''} onChange={(e) => ubahJam(o.id, e.target.value)} className="input input-sm w-40 shrink-0" /></label>
                    <button className="btn btn-ghost btn-sm ml-auto" onClick={() => ulangToken(o.id)}>Tautan baru</button>
                  </div>
                )}
                {!o.peran.includes('ustadz') && (
                  <details className="text-sm">
                    <summary className="cursor-pointer text-base-content/60">Ubah data</summary>
                    <div className="pt-2"><FormOrang awal={o} label="Simpan perubahan" simpan={(data) => ubahOrang(o.id, data)} /></div>
                  </details>
                )}
              </div>
            ))}
          </div>
          <div className="text-sm text-base-content/60 break-all">{tautan}</div>
        </Kartu>
        <Kartu>
          <h3 className="font-semibold">Jadwal kelas nahwu</h3>
          <form key={`${kelas.hari}${kelas.jam}${kelas.zona}`} onSubmit={simpanKelas} className="flex flex-col gap-1">
            <div className="grid grid-cols-2 gap-2">
              <fieldset className="fieldset"><legend className="fieldset-legend">Hari</legend>
                <select className="select w-full" name="hari" defaultValue={kelas.hari}>
                  {NAMA_HARI.map((n, i) => <option key={n} value={i}>{n}</option>)}
                </select></fieldset>
              <fieldset className="fieldset"><legend className="fieldset-legend">Jam mulai</legend>
                <input className="input w-full" type="time" name="jam" required defaultValue={kelas.jam} /></fieldset>
            </div>
            <fieldset className="fieldset"><legend className="fieldset-legend">Zona waktu kelas</legend>
              <input className="input w-full" name="zona" list="zona-daftar" required defaultValue={kelas.zona} /></fieldset>
            <p className="text-xs text-base-content/60">Minggu tugas rekaman berjalan dari kelas ini sampai kelas berikutnya. Tiap orang melihat jamnya di zona sendiri.</p>
            <button className="btn btn-primary btn-sm self-start">Simpan jadwal kelas</button>
          </form>
        </Kartu>
        <Kartu>
          <h3 className="font-semibold">Tambah peserta</h3>
          <FormOrang label="Tambah dan buat tautan" simpan={tambahOrang} />
        </Kartu>
      </>
    )}</Muat>
  );
}
