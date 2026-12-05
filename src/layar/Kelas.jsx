import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { kelasBerikutnya, tampilWaktu } from '../lib/pekan.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';

export default function Kelas() {
  const { me, versi } = useApp();
  const s = useData(async () => ({ rows: await repo.papan(), kelas: await repo.bacaKelas() }), [versi]);
  return (
    <Muat s={s}>{({ rows, kelas }) => (
      <>
        <Kepala judul="Kelas" ket="Jadwal kelas dan siapa yang sudah belajar hari ini." />
        <Kartu>
          <h3 className="font-semibold">Kelas berikutnya</h3>
          <p className="text-lg">{tampilWaktu(kelasBerikutnya(kelas, new Date()), me.zona)}</p>
          <p className="text-xs text-base-content/60">Waktu di zonamu ({me.zona}).</p>
        </Kartu>
        <Kartu>
          <ul className="list">
            {rows.map((r) => (
              <li key={r.id} className={`list-row items-center ${r.id === me.id ? 'bg-primary/10 rounded-box' : ''}`}>
                <div className="avatar avatar-placeholder"><div className="bg-neutral text-neutral-content w-10 rounded-full"><span>{r.nama.trim()[0]}</span></div></div>
                <div className="list-col-grow"><b>{r.nama}{r.id === me.id ? ' (kamu)' : ''}</b></div>
                {r.sudahHariIni ? <span className="badge badge-success">✓ Sudah</span> : <span className="badge badge-ghost">Belum</span>}
              </li>
            ))}
          </ul>
        </Kartu>
      </>
    )}</Muat>
  );
}
