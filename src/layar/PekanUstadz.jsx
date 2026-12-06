import { tampilWaktu } from '../lib/pekan.js';
import { namaAyat } from '../lib/surah.js';
import { POLA } from '../lib/tata-bahasa.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Langkah, Muat, Pilih, useApp } from '../ui.jsx';
import CariAyat from './CariAyat.jsx';

const OPSI_POLA = POLA.map(({ id, nama, grup }) => ({ id, nama, grup }));
const ref = (a) => `${a.surah}:${a.ayat}`;
const ket = 'text-sm text-base-content/60';

// Persiapan ustadz untuk minggu kelas yang berjalan, sebagai tiga langkah berurutan:
// pola, ayat yang dipakai (diperiksa dulu di tempat), lalu ayat rekaman dari ayat yang dipakai.
export default function PekanUstadz() {
  const { me, versi, refresh } = useApp();
  const s = useData(() => repo.bacaPekan(me.id), [me.id, versi]);
  const jalan = async (f) => { try { await f(); refresh(); } catch (e) { alert(e.message); } };

  return (
    <Muat s={s}>{(p) => {
      // `pakai` melempar galat ke pemanggilnya (panel periksa menampilkannya); PeriksaAyat memanggil refresh.
      const pakai = (a) => repo.setAyatPekan(me.id, [...p.ayat, { surah: a.surah, ayat: a.ayat }]);
      const lepas = (a) => jalan(async () => {
        await repo.setAyatPekan(me.id, p.ayat.filter((x) => ref(x) !== ref(a)));
        if (p.bacaan && ref(p.bacaan) === ref(a)) await repo.setAyatBacaan(me.id, null);
      });
      const opsiBacaan = [...p.ayat, ...(p.bacaan && !p.ayat.some((x) => ref(x) === ref(p.bacaan)) ? [p.bacaan] : [])]
        .map((a) => ({ id: ref(a), nama: namaAyat(a) }));
      return (
        <>
          <div className="px-1 mt-4">
            <h3 className="font-semibold">Persiapan minggu ini</h3>
            <p className="text-xs text-base-content/60">Sejak kelas {tampilWaktu(p.pekan, me.zona)}.</p>
          </div>

          <Langkah no={1} judul="Pilih pola" status={p.pola ? 'selesai' : 'aktif'}>
            <p className={ket}>Pola tata bahasa yang dipelajari minggu ini.</p>
            <Pilih label="Pola minggu ini" opsi={OPSI_POLA} nilai={p.pola} kosong="Belum dipilih" petunjuk="Cari pola, mis. manshub" ubah={(v) => jalan(() => repo.setPola(me.id, v))} />
          </Langkah>

          <Langkah no={2} judul="Pilih ayat" status={!p.pola ? 'tunggu' : p.ayat.length ? 'selesai' : 'aktif'}>
            {!p.pola ? <p className={ket}>Pilih pola dulu di langkah 1.</p> : (
              <>
                <p className={ket}>Ayat di bawah memuat pola itu (kata berpola disorot). Ketuk sebuah ayat, periksa arti katanya, lalu pakai.</p>
                {p.ayat.length > 0 && (
                  <ul className="flex flex-wrap gap-2" aria-label="Ayat yang dipakai">{p.ayat.map((a) => (
                    <li key={ref(a)} className="badge badge-lg badge-success badge-soft gap-1">{namaAyat(a)}
                      <button className="btn btn-ghost btn-xs px-1" aria-label={`Lepas ${namaAyat(a)}`} onClick={() => lepas(a)}>✕</button></li>
                  ))}</ul>
                )}
                <CariAyat polaId={p.pola} pilihan={p.ayat} pakai={pakai} lepas={lepas} />
              </>
            )}
          </Langkah>

          <Langkah no={3} judul="Pilih ayat rekaman" status={!p.ayat.length && !p.bacaan ? 'tunggu' : p.bacaan ? 'selesai' : 'aktif'}>
            {!opsiBacaan.length ? <p className={ket}>Pakai minimal satu ayat di langkah 2 dulu.</p> : (
              <>
                <p className={ket}>Ayat yang dibaca dan direkam peserta minggu ini, dari ayat yang dipakai.</p>
                <Pilih label="Ayat rekaman" opsi={opsiBacaan} nilai={p.bacaan ? ref(p.bacaan) : null} kosong="Belum dipilih"
                  ubah={(v) => jalan(() => repo.setAyatBacaan(me.id, v && { surah: Number(v.split(':')[0]), ayat: Number(v.split(':')[1]) }))} />
              </>
            )}
          </Langkah>
        </>
      );
    }}</Muat>
  );
}
