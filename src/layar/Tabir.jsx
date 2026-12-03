import { repo } from '../repo.js';
import { BATAS_DETIK } from '../useRekam.js';
import { useData } from '../useData.js';
import { CatatanUstadz, Kartu, Kepala, Langkah, Muat, fmt, useApp } from '../ui.jsx';

// Blok rekam ta'bir: rekam, dengarkan, kirim.
function BlokRekam({ sudah, audio }) {
  const { me, refresh, rekam } = useApp();
  if (sudah) return <><p className="text-sm text-base-content/60">Sudah terkirim.</p><audio className="w-full my-2" controls src={audio} /></>;
  if (rekam.peran === 'T' && rekam.status === 'merekam') {
    return <><p><span className="badge badge-error animate-pulse">Merekam</span> ceritamu <span className="font-mono">{fmt(rekam.detik)}</span> / {fmt(BATAS_DETIK)}</p>
      <button className="btn btn-primary btn-lg" onClick={rekam.berhenti}>Berhenti</button></>;
  }
  if (rekam.peran === 'T' && rekam.status === 'selesai') {
    const kirim = async () => {
      await repo.tambahSetoran(me.id, { peran: 'T', audio: rekam.url, waktu: new Date() });
      rekam.ulang();
      refresh();
    };
    return <><p>Dengarkan dulu sebelum dikirim:</p><audio className="w-full my-2" controls src={rekam.url} />
      <div className="join"><button className="btn btn-primary join-item" onClick={kirim}>Kirim</button><button className="btn btn-outline join-item" onClick={rekam.ulang}>Rekam ulang</button></div></>;
  }
  return <button className="btn btn-primary btn-lg" onClick={() => rekam.mulai('T')}>Mulai rekam ceritamu</button>;
}

// Tahap 2: ta'bir (cerita bebas). Hanya direkam; ustadz mendengarkannya di layar Koreksi.
export default function Tabir({ h }) {
  const { me, versi, rekam } = useApp();
  const { tanggal: tgl, jadwal: j } = h;

  const s = useData(async () => {
    const semua = await repo.daftarSetoran(me.id);
    const mineT = semua.find((x) => x.pemilik === me.id && x.tanggal === tgl && x.peran === 'T');
    const audioT = mineT ? (await repo.bacaSetoran(me.id, mineT.id)).audio : null;
    const koreksi = mineT ? await repo.daftarKoreksi(me.id, mineT.id) : [];
    return { mineT, audioT, koreksi };
  }, [me.id, versi, tgl, j]);

  return (
    <Muat s={s}>{({ mineT, audioT, koreksi }) => (
      <>
        <Kepala judul="Latihan hari ini" ket={mineT ? 'Selesai untuk hari ini ✓' : 'Langkah 1 dari 1'} />
        <Kartu>
          <p className="text-sm text-base-content/60">Ta'bir · {tgl}</p>
          <p className="text-lg">Tema: <b>{j.tema}</b></p>
          {j.target && <p className="text-sm">Target struktur: <b>{j.target}</b></p>}
          <p className="text-sm text-base-content/60">Ceritakan tema ini dengan kata-katamu sendiri dalam bahasa Arab.</p>
        </Kartu>
        <Langkah no={1} judul="Rekam ceritamu" status={mineT ? 'selesai' : 'aktif'}>
          <BlokRekam sudah={!!mineT} audio={audioT} />
          <div className="text-sm text-error">{rekam.galat}</div>
        </Langkah>
        <CatatanUstadz koreksi={koreksi} />
      </>
    )}</Muat>
  );
}
