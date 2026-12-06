import { useEffect, useState } from 'react';
import { tanpaHarakat } from '../lib/arab.js';
import { golongan, istilah } from '../lib/tata-bahasa.js';
import { repo } from '../repo.js';
import { useApp } from '../ui.jsx';

const SEG = { PREFIX: 'awalan', STEM: 'inti', SUFFIX: 'akhiran' };

// Morfologi satu kata dalam istilah kelas; hanya yang ada pada kata itu.
const jenisKata = ({ jenis }) => {
  const [g, n] = [golongan(jenis), istilah('jenis', jenis)];
  return g === n ? g : `${g} (${n})`;
};
const rincian = ({ morf }) => [
  ['jenis', jenisKata(morf)],
  ['akar', morf.akar],
  ['lemma', morf.lemma],
  ['i\'rab', istilah('kasus', morf.kasus)],
  ['waktu', istilah('aspek', morf.aspek)],
  ['mood', istilah('mood', morf.mood)],
  ['bentuk', istilah('bentuk', morf.bentuk)],
  ['jumlah', istilah('jumlah', morf.jumlah)],
  ['gender', istilah('gender', morf.gender)],
].filter(([, v]) => v);

function Kata({ k, arti, ubah, berubah }) {
  return (
    <li className="py-2 flex flex-col gap-1 border-t border-base-200 first:border-t-0">
      <div className="flex items-center gap-3">
        <input className={`input input-sm flex-1 ${berubah ? 'input-primary' : ''}`} aria-label={`Arti kata ${k.no}`} value={arti} onChange={(e) => ubah(e.target.value)} placeholder="Arti (boleh kosong)" />
        <span className="arab m-0 text-2xl shrink-0" lang="ar">{k.teks}</span>
      </div>
      <p className="text-xs text-base-content/55" dir="auto">
        {rincian(k).map(([label, nilai]) => `${label}: ${nilai}`).join(' · ')}
        {k.seg && ` · ${k.seg.map(([s, teks]) => `${SEG[s] ?? s} ${teks}`).join(' + ')}`}
      </p>
    </li>
  );
}

// Pemeriksaan satu ayat, terbuka di bawah ayat yang diketuk. Ustadz membaca arti tiap kata (bisa disunting);
// "Arti sudah benar" menandai ayat diperiksa sekaligus memakainya untuk minggu ini, karena hanya ayat yang
// sudah diperiksa yang boleh dipakai. Ayat yang sudah dipakai hanya bisa disimpan artinya atau dilepas.
export default function PeriksaAyat({ a, dipakai, pakai, lepas }) {
  const { me, refresh } = useApp();
  const [ayat, setAyat] = useState(null);
  const [arti, setArti] = useState({});
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    setAyat(null); setPesan('');
    repo.bacaAyat(me.id, a.surah, a.ayat).then((x) => {
      setAyat(x);
      setArti(Object.fromEntries(x.kata.map((k) => [k.no, k.arti])));
    }, (err) => setPesan(err.message));
  }, [a.surah, a.ayat, me.id]);

  const berubah = (k) => (arti[k.no] ?? '').trim() !== k.arti;

  const jalan = async (f) => {
    setSibuk(true); setPesan('');
    try {
      await repo.periksaAyat(me.id, a.surah, a.ayat, arti);
      await f?.();
      refresh();
    } catch (err) { setPesan(err.message); } finally { setSibuk(false); }
  };

  if (!ayat) return pesan ? <div role="alert" className="alert alert-error alert-soft text-sm">{pesan}</div> : <span className="loading loading-dots loading-sm" />;
  return (
    <div className="rounded-box bg-base-200/60 p-3 flex flex-col gap-3">
      <div>
        <p className="text-xs font-semibold text-base-content/60">Yang dilihat peserta saat merekam (tanpa harakat)</p>
        <p className="arab m-0" lang="ar" data-testid="tanpa-harakat">{ayat.kata.map((k) => tanpaHarakat(k.teks)).join(' ')}</p>
      </div>
      <div>
        <p className="text-xs font-semibold text-base-content/60">Periksa arti tiap kata. Ubah bila kurang tepat.</p>
        <ul>{ayat.kata.map((k) => <Kata key={k.no} k={k} arti={arti[k.no] ?? ''} berubah={berubah(k)} ubah={(v) => setArti({ ...arti, [k.no]: v })} />)}</ul>
      </div>
      {pesan && <div role="alert" className="alert alert-error alert-soft text-sm">{pesan}</div>}
      {dipakai ? (
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary btn-sm" disabled={sibuk || !ayat.kata.some(berubah)} onClick={() => jalan()}>Simpan arti</button>
          <button className="btn btn-ghost btn-sm text-error" disabled={sibuk} onClick={() => lepas(a)}>Lepas dari minggu ini</button>
        </div>
      ) : (
        <button className="btn btn-primary" disabled={sibuk} onClick={() => jalan(() => pakai(a))}>✓ Arti sudah benar, pakai ayat ini</button>
      )}
    </div>
  );
}
