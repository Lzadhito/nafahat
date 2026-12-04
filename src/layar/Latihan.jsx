import { useState } from 'react';
import { hariLokal, peranHari, tambahHari } from '../lib/akses.js';
import { repo } from '../repo.js';
import { BATAS_DETIK } from '../useRekam.js';
import { useData } from '../useData.js';
import { CatatanUstadz, Kartu, Kepala, Langkah, Muat, fmt, useApp } from '../ui.jsx';
import Pengingat from './Pengingat.jsx';
import Tabir from './Tabir.jsx';

export default function Latihan() {
  const { me, versi } = useApp();
  const s = useData(() => repo.jadwalHari(me.id), [me.id, versi]);
  return (
    <>
      <Muat s={s}>{(h) => (!h.jadwal ? <Kosong tgl={h.tanggal} /> : h.jadwal.tahap === 2 ? <Tabir h={h} /> : <Hiwar h={h} />)}</Muat>
      <CatatanKemarin />
      <Pengingat />
    </>
  );
}

// Catatan ustadz untuk setoran kemarin. Catatan hari ini belum ditampilkan, sesuai spec.
function CatatanKemarin() {
  const { me, versi } = useApp();
  const s = useData(async () => {
    const kemarin = tambahHari(hariLokal(me.zona, new Date()), -1);
    const milik = (await repo.daftarSetoran(me.id)).filter((x) => x.pemilik === me.id && x.tanggal === kemarin);
    return (await Promise.all(milik.map((x) => repo.daftarKoreksi(me.id, x.id)))).flat();
  }, [me.id, versi]);
  return <Muat s={s}>{(koreksi) => <CatatanUstadz koreksi={koreksi} />}</Muat>;
}

const Kosong = ({ tgl }) => (
  <>
    <Kepala judul="Latihan hari ini" ket="Belum ada latihan untuk hari ini." />
    <Kartu><p>Belum ada potongan untuk {tgl}. Ustadz akan mengaturnya, cek lagi nanti.</p></Kartu>
  </>
);

// Tahap 1: hiwar (dialog). Tiap peserta menghafal dan merekam bagiannya sendiri.
function Hiwar({ h }) {
  const { me, versi, refresh, rekam } = useApp();
  const [samar, setSamar] = useState(false);
  const tgl = h.tanggal;

  // Sisi hari ini (A/B) memegang semua tokoh yang ditetapkan ke sisi itu. Kalau potongan hari ini tidak punya
  // satu baris pun dari sisimu, seluruh potongan menjadi bagianmu.
  const peran = peranHari(tgl);
  const adaBagian = h.baris.some((b) => h.sisi[b.peran] === peran);
  const punyaku = (b) => !adaBagian || h.sisi[b.peran] === peran;
  const milik = [...new Set(h.baris.filter(punyaku).map((b) => b.peran))].join(' · ');

  const s = useData(async () => {
    const semua = await repo.daftarSetoran(me.id);
    const mine = semua.find((x) => x.pemilik === me.id && x.tanggal === tgl && x.peran === peran);
    const mineAudio = mine ? (await repo.bacaSetoran(me.id, mine.id)).audio : null;
    return { mine, mineAudio };
  }, [me.id, versi, tgl, h.jadwal]);

  return (
    <Muat s={s}>{({ mine, mineAudio }) => {
      const status = mine ? 'Selesai untuk hari ini ✓' : 'Langkah 1 dari 2';

      const kirim = async () => {
        await repo.tambahSetoran(me.id, { peran: rekam.peran, audio: rekam.url, waktu: new Date() });
        rekam.ulang();
        refresh();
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
          <Kepala judul="Latihan hari ini" ket={status} />
          <Langkah no={1} judul="Baca & hafalkan bagianmu" status={mine ? 'selesai' : 'aktif'}>
            <p className="text-sm text-base-content/60">{h.judul} · {tgl}</p>
            {h.jadwal.model && <><p className="text-sm">Dengarkan model dulu:</p><audio className="w-full" controls src={h.jadwal.model} /></>}
            <div className={samar ? 'samar' : ''}>
              {h.baris.map((b, i) => (
                <p key={i} className={`arab ${punyaku(b) ? 'milik' : ''}`}>
                  <span className={`badge ${punyaku(b) ? 'badge-primary' : 'badge-ghost'} badge-sm`}>{b.peran}{punyaku(b) ? ' · bagianmu' : ''}</span><br />{b.teks}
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
          {rekam.status !== 'merekam' && h.semua.length > 0 && (
            <Kartu>
              <details>
                <summary className="cursor-pointer font-semibold">Lihat seluruh hiwar</summary>
                <p className="text-xs text-base-content/60 mt-2">{h.judul} · baris hari ini ({h.jadwal.dari}–{h.jadwal.sampai}) ditandai.</p>
                {h.semua.map((b) => {
                  const hariIni = b.no >= h.jadwal.dari && b.no <= h.jadwal.sampai;
                  return (
                    <p key={b.no} className={`arab ${hariIni ? 'milik' : 'opacity-50'}`}>
                      <span className={`badge ${hariIni ? 'badge-primary' : 'badge-ghost'} badge-sm`}>{b.no}. {b.peran}</span><br />{b.teks}
                    </p>
                  );
                })}
              </details>
            </Kartu>
          )}
        </>
      );
    }}</Muat>
  );
}
