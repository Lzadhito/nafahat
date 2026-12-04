import { useState } from 'react';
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
  const [pustaka, setPustaka] = useState(null);
  const s = useData(async () => ({ orang: await repo.bacaOrang(), ukuran: await repo.bacaUkuran() }), [me.id, versi]);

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
  const simpanUkuran = async (e) => {
    e.preventDefault();
    try {
      await repo.setUkuran(me.id, Number(new FormData(e.target).get('ukuran')));
      refresh();
    } catch (err) { alert(err.message); }
  };
  // Pustaka hiwar dari berkas ekstraksi (di luar git). Dibaca di browser; tidak pernah masuk build.
  const muatPustaka = async (e) => {
    const berkas = e.target.files[0];
    e.target.value = '';
    if (!berkas) return;
    try {
      const data = JSON.parse(await berkas.text());
      const { ditambah, dilewati } = await repo.muatPustaka(me.id, data);
      setPustaka({ ok: true, pesan: `${ditambah} hiwar ditambahkan${dilewati ? `, ${dilewati} sudah ada (tidak diubah)` : ''}.` });
      refresh();
    } catch (err) {
      setPustaka({ ok: false, pesan: err instanceof SyntaxError ? 'Berkas pustaka tidak valid: bukan JSON.' : err.message });
    }
  };
  const simpanHiwar = async (e) => {
    e.preventDefault();
    const form = e.target;
    const f = Object.fromEntries(new FormData(form));
    const baris = f.baris.split('\n').map((x) => x.trim()).filter(Boolean).map((x, i) => {
      const [peran, ...teks] = x.split('|');
      return { no: i + 1, peran: peran.trim(), teks: teks.join('|').trim() };
    });
    await repo.tambahHiwar(me.id, { judul: f.judul, baris });
    form.reset();
    refresh();
  };

  return (
    <Muat s={s}>{({ orang, ukuran }) => (
      <>
        <Kepala judul="Atur" ket="Peserta, jam pengingat, dan teks hiwar." />
        <Kartu>
          <h3 className="font-semibold">Peserta</h3>
          <div className="divide-y divide-base-200">
            {orang.map((o) => (
              <div key={o.id} className="py-3 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2"><b>{o.nama}</b><span className="badge badge-ghost badge-sm">{o.peran.join(', ')} · {o.zona}</span></div>
                {o.peran.includes('peserta') && (
                  <div className="flex items-center gap-2">
                    <label className="text-sm text-base-content/60 flex items-center gap-2">Pengingat <input type="time" aria-label={`Jam pengingat ${o.nama}`} defaultValue={o.jam ?? ''} onChange={(e) => ubahJam(o.id, e.target.value)} className="input input-sm w-auto" /></label>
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
          <h3 className="font-semibold">Tambah peserta</h3>
          <FormOrang label="Tambah dan buat tautan" simpan={tambahOrang} />
        </Kartu>
        <Kartu>
          <h3 className="font-semibold">Ukuran potongan harian</h3>
          <form onSubmit={simpanUkuran} className="flex items-end gap-2">
            <fieldset className="fieldset"><legend className="fieldset-legend">Baris per hari (8 = 4 pasang)</legend>
              <input key={ukuran} className="input w-full" type="number" name="ukuran" min="1" max="40" defaultValue={ukuran} required /></fieldset>
            <button className="btn btn-primary btn-sm mb-1">Simpan</button>
          </form>
          <p className="text-xs text-base-content/60">Berlaku untuk jadwal yang dibuat sesudahnya.</p>
        </Kartu>
        <Kartu>
          <h3 className="font-semibold">Muat pustaka hiwar</h3>
          <p className="text-xs text-base-content/60">Pilih berkas pustaka (JSON) dari perangkatmu. Hiwar yang sudah ada tidak ditimpa.</p>
          <input type="file" accept="application/json,.json" aria-label="Berkas pustaka hiwar" className="file-input w-full" onChange={muatPustaka} />
          {pustaka && <div role="status" className={`alert ${pustaka.ok ? 'alert-success' : 'alert-error'} alert-soft text-sm`}>{pustaka.pesan}</div>}
        </Kartu>
        <Kartu>
          <h3 className="font-semibold">Tambah hiwar</h3>
          <form onSubmit={simpanHiwar}>
            <fieldset className="fieldset"><legend className="fieldset-legend">Judul</legend><input className="input w-full" name="judul" required /></fieldset>
            <fieldset className="fieldset"><legend className="fieldset-legend">Isi: satu baris per ucapan, format <code>nama tokoh | teks</code></legend>
              <textarea className="textarea w-full" name="baris" rows={6} required placeholder="الرجل | السلام عليكم" /></fieldset>
            <button className="btn btn-primary">Simpan hiwar</button>
          </form>
        </Kartu>
      </>
    )}</Muat>
  );
}
