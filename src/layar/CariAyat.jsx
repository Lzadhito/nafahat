import { useEffect, useState } from 'react';
import { dihindari, namaAyat, SURAH } from '../lib/surah.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Pilih, useApp } from '../ui.jsx';
import PeriksaAyat from './PeriksaAyat.jsx';

const HALAMAN = 20;
const ref = (a) => `${a.surah}:${a.ayat}`;
const OPSI_SURAH = SURAH.filter((s) => !dihindari(s.no)).map((s) => ({ id: s.no, nama: s.nama, ket: `${s.no} · ${s.ayat} ayat` }));

// Langkah 2: daftar ayat yang memuat pola minggu ini (kata berpola disorot), bisa dibatasi ke satu surah atau
// satu ayat. Mengetuk ayat membuka pemeriksaan artinya tepat di bawahnya; dari sana ayat dipakai untuk minggu ini.
export default function CariAyat({ polaId, pilihan, pakai, lepas }) {
  const { me, versi } = useApp();
  const cek = useData(() => repo.daftarAyatDiperiksa(me.id), [me.id, versi]);
  const sudah = new Set((cek.data ?? []).map(ref));
  const dipakai = new Set(pilihan.map(ref));
  const [surah, setSurah] = useState(null);
  const [no, setNo] = useState('');
  const [terbuka, setTerbuka] = useState(null);
  const [h, setH] = useState(null); // null = belum termuat: jangan tampilkan "0 ayat" saat masih memuat
  const [galat, setGalat] = useState('');
  const [muat, setMuat] = useState(false);

  const ambil = async (dari) => {
    setMuat(true); setGalat('');
    try {
      // Satu ayat tertentu dibuka langsung, walau tidak memuat pola (tanpa sorotan).
      const r = no
        ? await repo.bacaAyat(me.id, surah, Number(no)).then((a) => ({ total: 1, hasil: [{ surah, ayat: a.ayat, kata: a.kata }] }))
        : await repo.cariAyat(me.id, polaId, { surah: surah ?? undefined, dari, jumlah: HALAMAN });
      setH((lama) => ({ total: r.total, hasil: dari && lama ? [...lama.hasil, ...r.hasil] : r.hasil }));
    } catch (e) { setGalat(e.message); } finally { setMuat(false); }
  };
  useEffect(() => { if (polaId) ambil(0); else setH(null); }, [polaId, surah, no]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = (k) => dipakai.has(k)
    ? <span className="badge badge-success badge-sm">✓ Dipakai</span>
    : sudah.has(k) ? <span className="badge badge-ghost badge-sm">Diperiksa</span> : null;

  return (
    <>
      <div className="flex gap-2">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold mb-1">Surah</p>
          <Pilih label="Surah" opsi={OPSI_SURAH} nilai={surah} kosong="Semua surah" petunjuk="Cari nama atau nomor surah" ubah={(v) => { setSurah(v); setNo(''); }} />
        </div>
        {surah && (
          <div className="w-28 shrink-0">
            <p className="text-xs font-semibold mb-1">Ayat</p>
            <select className="select w-full" aria-label="Ayat" value={no} onChange={(e) => setNo(e.target.value)}>
              <option value="">Semua</option>
              {Array.from({ length: SURAH[surah - 1].ayat }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
          </div>
        )}
      </div>
      {galat && <div role="alert" className="alert alert-error alert-soft text-sm">{galat}</div>}
      {!h && !galat && <span className="loading loading-dots loading-sm" aria-label="Memuat ayat" />}
      {h && !no && <p className="text-xs text-base-content/60" data-testid="jumlah-ayat">{h.total} ayat memuat pola ini{h.total > h.hasil.length ? `, ${h.hasil.length} ditampilkan` : ''}.</p>}
      <ul>
        {(h?.hasil ?? []).map((a) => {
          const k = ref(a);
          const buka = terbuka === k;
          return (
            <li key={k} className="border-t border-base-200 py-1">
              <button type="button" aria-expanded={buka} className="w-full text-left py-1 flex flex-col gap-1" onClick={() => setTerbuka(buka ? null : k)}>
                <span className="flex items-center justify-between gap-2">
                  <b className="text-sm">{namaAyat(a)}</b>
                  <span className="flex items-center gap-2">
                    {status(k)}
                    <span className="text-xs text-primary font-semibold">{buka ? 'Tutup ▴' : dipakai.has(k) ? 'Lihat ▾' : 'Periksa ▾'}</span>
                  </span>
                </span>
                <span className="arab block m-0" lang="ar">{a.kata.map((w) => <span key={w.no}>{w.cocok ? <mark className="bg-warning/60 rounded px-0.5">{w.teks}</mark> : w.teks}{' '}</span>)}</span>
              </button>
              {buka && (
                <div className="pb-2">
                  <PeriksaAyat a={a} dipakai={dipakai.has(k)} pakai={async (x) => { await pakai(x); setTerbuka(null); }} lepas={lepas} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {h && !no && h.total > h.hasil.length && <button className="btn btn-sm" disabled={muat} onClick={() => ambil(h.hasil.length)}>Tampilkan lebih banyak</button>}
    </>
  );
}
