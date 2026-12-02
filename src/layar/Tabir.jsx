import { repo } from '../repo.js';
import { BATAS_DETIK } from '../useRekam.js';
import { useData } from '../useData.js';
import { CatatanUstadz, Kartu, Kepala, Langkah, Muat, fmt, useApp } from '../ui.jsx';

// Satu blok rekam untuk satu peran ('T' ta'bir, 'R' balasan).
function BlokRekam({ peran, label, sudah, audio, untuk }) {
  const { me, refresh, rekam } = useApp();
  if (sudah) return <><p className="text-sm text-base-content/60">Sudah terkirim.</p><audio className="w-full my-2" controls src={audio} /></>;
  if (rekam.peran === peran && rekam.status === 'merekam') {
    return <><p><span className="badge badge-error animate-pulse">Merekam</span> {label} <span className="font-mono">{fmt(rekam.detik)}</span> / {fmt(BATAS_DETIK)}</p>
      <button className="btn btn-primary btn-lg" onClick={rekam.berhenti}>Berhenti</button></>;
  }
  if (rekam.peran === peran && rekam.status === 'selesai') {
    const kirim = async () => {
      await repo.tambahSetoran(me.id, { peran: rekam.peran, audio: rekam.url, untuk: rekam.untuk, waktu: new Date() });
      rekam.ulang();
      refresh();
    };
    return <><p>Dengarkan dulu sebelum dikirim:</p><audio className="w-full my-2" controls src={rekam.url} />
      <div className="join"><button className="btn btn-primary join-item" onClick={kirim}>Kirim</button><button className="btn btn-outline join-item" onClick={rekam.ulang}>Rekam ulang</button></div></>;
  }
  return <button className="btn btn-primary btn-lg" onClick={() => rekam.mulai(peran, '', untuk || null)}>Mulai rekam {label}</button>;
}

// Tahap 2: ta'bir (cerita bebas) lalu balasan untuk ta'bir mitra. Akhwat hanya 'T': mitranya ustadz, yang mendengar di antrean.
export default function Tabir({ h }) {
  const { me, versi, rekam } = useApp();
  const { tanggal: tgl, jadwal: j } = h;

  const s = useData(async () => {
    const semua = await repo.daftarSetoran(me.id);
    const pas = await repo.mitraSaya(me.id, tgl);
    const ambilAudio = async (x) => (x ? (await repo.bacaSetoran(me.id, x.id)).audio : null);
    const mineT = semua.find((x) => x.pemilik === me.id && x.tanggal === tgl && x.peran === 'T');
    const mineR = semua.find((x) => x.pemilik === me.id && x.tanggal === tgl && x.peran === 'R');
    const asalT = pas ? semua.findLast((x) => x.pemilik === pas.id && x.peran === 'T' && x.tanggal === tgl) : null;
    const koreksi = (await Promise.all([mineT, mineR].filter(Boolean).map((x) => repo.daftarKoreksi(me.id, x.id)))).flat();
    return { pas, mineT, mineR, asalT, koreksi, audioT: await ambilAudio(mineT), audioR: await ambilAudio(mineR), audioAsal: await ambilAudio(asalT) };
  }, [me.id, versi, tgl, j]);

  return (
    <Muat s={s}>{({ pas, mineT, mineR, asalT, koreksi, audioT, audioR, audioAsal }) => {
      const balas = !pas
        ? <p className="text-sm text-base-content/60">Kamu bermitra dengan ustadz: beliau mendengar ta'birmu langsung di layar Koreksi, jadi tidak ada balasan.</p>
        : !asalT
          ? <p className="text-sm text-base-content/60">Menunggu ta'bir {pas.nama}. Setelah itu kamu bisa mendengar dan membalasnya di sini.</p>
          : <><p>Dengarkan ta'bir {pas.nama}, lalu balas:</p><audio className="w-full" controls src={audioAsal} />
            <BlokRekam peran="R" label="balasan" sudah={!!mineR} audio={audioR} untuk={asalT.id} /></>;
      const info = !mineT ? 'Langkah 1 dari 2' : pas && !mineR ? 'Langkah 2 dari 2' : 'Selesai untuk hari ini ✓';
      return (
        <>
          <Kepala judul="Latihan hari ini" ket={`${info}${pas ? ` · Mitramu: ${pas.nama}` : ' · Mitramu: ustadz'}`} />
          <Kartu>
            <p className="text-sm text-base-content/60">Ta'bir · {tgl}</p>
            <p className="text-lg">Tema: <b>{j.tema}</b></p>
            {j.target && <p className="text-sm">Target struktur: <b>{j.target}</b></p>}
            <p className="text-sm text-base-content/60">Ceritakan tema ini dengan kata-katamu sendiri dalam bahasa Arab.</p>
          </Kartu>
          <Langkah no={1} judul="Rekam ceritamu" status={mineT ? 'selesai' : 'aktif'}>
            <BlokRekam peran="T" label="ceritamu" sudah={!!mineT} audio={audioT} />
            <div className="text-sm text-error">{rekam.galat}</div>
          </Langkah>
          {pas
            ? <Langkah no={2} judul={`Balas ${pas.nama}`} status={mineR ? 'selesai' : asalT ? 'aktif' : 'tunggu'}>{balas}</Langkah>
            : <Kartu>{balas}</Kartu>}
          <CatatanUstadz koreksi={koreksi} />
        </>
      );
    }}</Muat>
  );
}
