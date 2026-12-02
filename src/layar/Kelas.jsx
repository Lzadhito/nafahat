import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Kepala, Muat, useApp } from '../ui.jsx';

export default function Kelas() {
  const { me, versi } = useApp();
  const s = useData(() => repo.papan(), [versi]);
  return (
    <Muat s={s}>{(rows) => (
      <>
        <Kepala judul="Kelas" ket="Siapa yang sudah latihan hari ini, dan berapa hari berturut-turut." />
        <Kartu>
          <ul className="list">
            {rows.map((r) => (
              <li key={r.id} className={`list-row items-center ${r.id === me.id ? 'bg-primary/10 rounded-box' : ''}`}>
                <div className="avatar avatar-placeholder"><div className="bg-neutral text-neutral-content w-10 rounded-full"><span>{r.nama.trim()[0]}</span></div></div>
                <div className="list-col-grow"><b>{r.nama}{r.id === me.id ? ' (kamu)' : ''}</b><br /><span className="text-sm text-base-content/60">🔥 {r.rangkaian} hari</span></div>
                {r.sudahHariIni ? <span className="badge badge-success">✓ Sudah</span> : <span className="badge badge-ghost">Belum</span>}
              </li>
            ))}
          </ul>
          <p className="text-xs text-base-content/60">Libur 1 hari tidak memutus rangkaian; libur 2 hari berturut-turut baru memutus.</p>
        </Kartu>
      </>
    )}</Muat>
  );
}
