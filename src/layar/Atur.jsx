import { useState } from 'react';
import { hariLokal } from '../lib/akses.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';

// Admin: tanpa akses audio.
export default function Atur() {
  const { me, versi, refresh } = useApp();
  const [tautan, setTautan] = useState('');
  const s = useData(async () => ({
    orang: await repo.bacaOrang(),
    mitra: await repo.mitraTabel(me.id, hariLokal('Asia/Jakarta', new Date())),
  }), [me.id, versi]);

  const ubahJam = async (id, jam) => {
    try { await repo.setJam(me.id, id, jam); } catch (e) { alert(e.message); }
  };
  const ulangToken = async (id) => {
    const token = await repo.buatUlangToken(me.id, id);
    setTautan(`Tautan baru: ${location.origin}${location.pathname}?t=${token}`);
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
    <Muat s={s}>{({ orang, mitra }) => (
      <>
        <Kepala judul="Atur" ket="Peserta, jam pengingat, mitra mingguan, dan teks hiwar." />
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
              </div>
            ))}
          </div>
          <div className="text-sm text-base-content/60 break-all">{tautan}</div>
        </Kartu>
        <Kartu>
          <h3 className="font-semibold">Mitra minggu ini</h3>
          <div className="flex flex-wrap gap-2">{mitra.map(([a, b]) => <span key={`${a}-${b}`} className="badge badge-lg badge-outline">{a} ↔ {b}</span>)}</div>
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
