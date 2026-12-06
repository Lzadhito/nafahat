import { useState } from 'react';
import { namaAyat } from '../lib/surah.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Galat, Kartu, Kepala, Muat, useApp } from '../ui.jsx';
import TugasPekan from './TugasPekan.jsx';

// Seluruh ayat berharakat dengan kata yang ditanyakan disorot.
const Ayat = ({ s }) => (
  <p className="arab" lang="ar" data-testid="ayat">
    {s.kata.map((k) => <span key={k.no}>{k.no === s.target ? <mark className="bg-warning/60 rounded px-1">{k.teks}</mark> : k.teks}{' '}</span>)}
  </p>
);

const kelasPilihan = (s, o, dipilih) => {
  if (dipilih === undefined) return 'btn-outline';
  if (o.id === s.benar) return 'btn-success';
  return o.id === dipilih ? 'btn-error' : 'btn-ghost opacity-60';
};

function Soal({ s, no, jumlah, dipilih, pilih, lanjut }) {
  const jawab = dipilih !== undefined;
  const benar = dipilih === s.benar;
  const teksBenar = s.opsi.find((o) => o.id === s.benar).teks;
  return (
    <Kartu>
      <progress className="progress progress-primary" value={no} max={jumlah} aria-label="Kemajuan kuis" />
      <p className="text-sm text-base-content/60">Soal {no} dari {jumlah} · {namaAyat(s)}</p>
      <Ayat s={s} />
      <h3 className="font-semibold">{s.tanya}</h3>
      <div className="flex flex-col gap-2" role="group" aria-label="Pilihan jawaban">
        {s.opsi.map((o) => (
          <button key={o.id} onClick={() => !jawab && pilih(o.id)} dir="auto"
            className={`btn btn-block h-auto min-h-12 py-2 justify-start text-left whitespace-normal ${jawab ? 'pointer-events-none' : ''} ${kelasPilihan(s, o, dipilih)}`}>
            {o.teks}{jawab && o.id === s.benar && ' ✓'}
          </button>
        ))}
      </div>
      {jawab && (
        <>
          <div role="status" className={`alert alert-soft ${benar ? 'alert-success' : 'alert-error'}`}>
            {benar ? 'Benar ✓' : <span>Kurang tepat. Jawaban yang benar: <b dir="auto">{teksBenar}</b></span>}
          </div>
          <button className="btn btn-primary" onClick={lanjut}>{no === jumlah ? 'Lihat hasil' : 'Soal berikutnya'}</button>
        </>
      )}
    </Kartu>
  );
}

// Satu putaran kuis. Penyelesaian pertama hari itu disimpan; putaran ulang hanya latihan dan tidak disimpan.
function Kuis({ data }) {
  const { me, refresh } = useApp();
  const soal = data.pertanyaan;
  const [fase, setFase] = useState(data.selesai ? 'sudah' : 'soal'); // sudah | soal | hasil
  const [no, setNo] = useState(0);
  const [jawab, setJawab] = useState([]);
  const [galat, setGalat] = useState(null);

  const mulaiLagi = () => { setNo(0); setJawab([]); setFase('soal'); };
  const lanjut = async () => {
    if (no + 1 < soal.length) { setNo(no + 1); return; }
    try {
      if (!data.selesai) { await repo.selesaiKuis(me.id, jawab); refresh(); }
      setFase('hasil');
    } catch (e) { setGalat(e); }
  };

  if (fase === 'sudah') {
    return (
      <Kartu>
        <h3 className="font-semibold">Kuis hari ini sudah selesai ✓</h3>
        <p>Nilai pertamamu: <b>{data.selesai.benar} dari {soal.length}</b> benar. Hari ini sudah tercatat belajar.</p>
        <button className="btn btn-outline self-start" onClick={mulaiLagi}>Latihan lagi</button>
      </Kartu>
    );
  }
  if (fase === 'hasil') {
    const benar = soal.filter((s, i) => jawab[i] === s.benar).length;
    return (
      <Kartu>
        <h3 className="font-semibold">Selesai! {benar} dari {soal.length} benar</h3>
        <ul className="flex flex-col gap-1 text-sm">
          {soal.map((s, i) => (
            <li key={i} className="flex items-baseline gap-2">
              <span className={jawab[i] === s.benar ? 'text-success' : 'text-error'} aria-label={jawab[i] === s.benar ? 'benar' : 'salah'}>{jawab[i] === s.benar ? '✓' : '✗'}</span>
              <span className="arab m-0 text-xl leading-normal" lang="ar">{s.kata.find((k) => k.no === s.target).teks}</span>
              <span className="text-base-content/60" dir="auto">{s.opsi.find((o) => o.id === s.benar).teks}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-base-content/60">Hari ini sudah tercatat belajar. Latihan ulang tidak mengubah catatanmu.</p>
        <button className="btn btn-primary self-start" onClick={mulaiLagi}>Ulangi latihan</button>
      </Kartu>
    );
  }
  return (
    <>
      {galat && <Galat e={galat} />}
      <Soal s={soal[no]} no={no + 1} jumlah={soal.length} dipilih={jawab[no]}
        pilih={(id) => setJawab((j) => { const b = [...j]; b[no] = id; return b; })} lanjut={lanjut} />
    </>
  );
}

export default function Latihan() {
  const { me, versi } = useApp();
  const s = useData(() => repo.bacaKuis(me.id), [me.id, versi]);
  return (
    <>
      <Kepala judul="Latihan hari ini" ket="Lima soal tentang ayat Al-Qur'an, sekitar lima menit." />
      <Muat s={s}>{(d) => d.pertanyaan
        ? <Kuis key={d.tanggal} data={d} />
        : <Kartu><h3 className="font-semibold">Kuis hari ini belum siap</h3><p>Ustadz belum memeriksa cukup ayat untuk membuat kuis. Cek lagi nanti; hari ini belum dihitung.</p></Kartu>}
      </Muat>
      <TugasPekan />
    </>
  );
}
