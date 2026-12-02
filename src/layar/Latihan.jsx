import { useState } from 'react';
import { peranHari } from '../lib/akses.js';
import { repo } from '../repo.js';
import { BATAS_DETIK } from '../useRekam.js';
import { useData } from '../useData.js';
import { CatatanUstadz, Kartu, Kepala, Langkah, Muat, fmt, peranLain, useApp } from '../ui.jsx';
import Pengingat from './Pengingat.jsx';
import Tabir from './Tabir.jsx';

export default function Latihan() {
  const { me, versi } = useApp();
  const s = useData(() => repo.jadwalHari(me.id), [me.id, versi]);
  return (
    <>
      <Muat s={s}>{(h) => (!h.jadwal ? <Kosong tgl={h.tanggal} /> : h.jadwal.tahap === 2 ? <Tabir h={h} /> : <Hiwar h={h} />)}</Muat>
      <Pengingat />
    </>
  );
}

const Kosong = ({ tgl }) => (
  <>
    <Kepala judul="Latihan hari ini" ket="Belum ada latihan untuk hari ini." />
    <Kartu><p>Belum ada potongan untuk {tgl}. Ustadz akan mengaturnya, cek lagi nanti.</p></Kartu>
  </>
);

// Tahap 1: hiwar (dialog) bermitra.
function Hiwar({ h }) {
  const { me, versi, refresh, rekam } = useApp();
  const [samar, setSamar] = useState(false);
  const tgl = h.tanggal;

  const s = useData(async () => {
    const pas = await repo.mitraSaya(me.id, tgl);
    const peran = peranHari(tgl, me.id, pas?.id);
    const label = [...new Set(h.baris.map((b) => b.peran))];
    const milik = label[peran === 'A' ? 0 : 1];
    const semua = await repo.daftarSetoran(me.id);
    const mine = semua.find((x) => x.pemilik === me.id && x.tanggal === tgl && x.peran === peran);
    const mineAudio = mine ? (await repo.bacaSetoran(me.id, mine.id)).audio : null;
    const partnerS = pas ? semua.findLast((x) => x.pemilik === pas.id && x.peran === peranLain(peran)) : null;
    const partnerAudio = partnerS ? (await repo.bacaSetoran(me.id, partnerS.id)).audio : null;
    const koreksi = mine ? await repo.daftarKoreksi(me.id, mine.id) : [];
    return { pas, peran, milik, mine, mineAudio, partnerS, partnerAudio, koreksi };
  }, [me.id, versi, tgl, h.jadwal]);

  return (
    <Muat s={s}>{({ pas, peran, milik, mine, mineAudio, partnerS, partnerAudio, koreksi }) => {
      const namaPas = pas?.nama;
      const adaGabungan = mine && partnerS;
      const posisi = !mine ? (rekam.status === 'idle' ? 1 : 2) : 3;
      const status = adaGabungan ? 'Selesai untuk hari ini ✓' : `Langkah ${posisi} dari 3`;

      const kirim = async () => {
        await repo.tambahSetoran(me.id, { peran: rekam.peran, audio: rekam.url, untuk: rekam.untuk, waktu: new Date() });
        rekam.ulang();
        refresh();
      };
      const putarGabungan = () => {
        const a = new Audio(mineAudio);
        a.onended = () => new Audio(partnerAudio).play();
        a.play();
      };

      let setor;
      if (mine) {
        setor = <><p className="text-sm text-base-content/60">Sudah terkirim.</p><audio className="w-full" controls src={mineAudio} /></>;
      } else if (rekam.status === 'merekam') {
        setor = <><p><span className="badge badge-error animate-pulse">Merekam</span> <span className="font-mono">{fmt(rekam.detik)}</span> / {fmt(BATAS_DETIK)}</p>
          <button className="btn btn-primary btn-lg" onClick={rekam.berhenti}>Berhenti</button></>;
      } else if (rekam.status === 'selesai') {
        setor = <><p>Dengarkan dulu sebelum dikirim:</p><audio className="w-full" controls src={rekam.url} />
          <div className="join"><button className="btn btn-primary join-item" onClick={kirim}>Kirim</button><button className="btn btn-outline join-item" onClick={rekam.ulang}>Rekam ulang</button></div></>;
      } else {
        setor = <><p className="text-sm text-base-content/60">Ucapkan baris yang bertanda "bagianmu" ({milik}), tanpa melihat teks. Maksimal {fmt(BATAS_DETIK)}.</p>
          <button className="btn btn-primary btn-lg" onClick={() => rekam.mulai(peran, milik)}>Mulai rekam</button></>;
      }

      return (
        <>
          <Kepala judul="Latihan hari ini" ket={`${status}${pas ? ` · Mitramu: ${namaPas}` : ''}`} />
          <Langkah no={1} judul="Baca & hafalkan bagianmu" status={mine ? 'selesai' : 'aktif'}>
            <p className="text-sm text-base-content/60">{h.judul} · {tgl}</p>
            <div className={samar ? 'samar' : ''}>
              {h.baris.map((b, i) => (
                <p key={i} className={`arab ${b.peran === milik ? 'milik' : ''}`}>
                  <span className={`badge ${b.peran === milik ? 'badge-primary' : 'badge-ghost'} badge-sm`}>{b.peran}{b.peran === milik ? ' · bagianmu' : ''}</span><br />{b.teks}
                </p>
              ))}
            </div>
            <label className="label cursor-pointer justify-start gap-3">
              <input type="checkbox" className="toggle toggle-sm toggle-primary" checked={samar} onChange={(e) => setSamar(e.target.checked)} /> Sembunyikan teks untuk menguji hafalan
            </label>
          </Langkah>
          <Langkah no={2} judul="Rekam bagianmu" status={mine ? 'selesai' : 'aktif'}>
            {setor}<div className="text-sm text-error">{rekam.galat}</div>
          </Langkah>
          <Langkah no={3} judul="Dengarkan bersama mitra" status={adaGabungan ? 'aktif' : 'tunggu'}>
            {adaGabungan
              ? <><p className="text-sm text-base-content/60">Rekamanmu dan rekaman {namaPas} diputar berurutan seperti percakapan.</p><button className="btn btn-primary" onClick={putarGabungan}>Putar percakapan</button></>
              : <p className="text-sm text-base-content/60">{pas ? `Menunggu ${namaPas} merekam. Kamu bisa memutarnya di sini setelah itu.` : 'Belum ada mitra minggu ini.'}</p>}
          </Langkah>
          <CatatanUstadz koreksi={koreksi} />
        </>
      );
    }}</Muat>
  );
}
