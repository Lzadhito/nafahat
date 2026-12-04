import { sisiHiwar } from '../lib/jadwal.js';

// Pratinjau hiwar untuk ustadz saat menjadwalkan: seluruh teks, pembagian hari, sisi A/B tiap tokoh, dan
// baris yang diragukan saat ekstraksi. Teks dan tokoh bisa disunting; menambah, menghapus, dan memindah
// baris hanya selama hiwar belum pernah dijadwalkan (`terkunci` = false). Perubahan hanya ada di draf
// (`baris`, `atur`) milik pemanggil dan baru disimpan bersama jadwal.
export default function PratinjauHiwar({ baris, atur, terkunci, rencana, galat, ubahBaris, ubahSisi }) {
  const sisi = sisiHiwar(baris, atur);
  const tokoh = Object.keys(sisi);
  const sisiKosong = tokoh.length >= 2 && !(Object.values(sisi).includes('A') && Object.values(sisi).includes('B'));
  const awalHari = new Map(rencana.map((r, i) => [r.dari, { ...r, hari: i + 1 }]));

  const set = (i, ubah) => ubahBaris((b) => b.map((x, j) => (j === i ? { ...x, ...ubah } : x)));
  const sisip = (i) => ubahBaris((b) => [...b.slice(0, i + 1), { peran: b[i].peran, teks: '' }, ...b.slice(i + 1)]);
  const hapus = (i) => ubahBaris((b) => b.filter((_, j) => j !== i));
  const geser = (i, arah) => ubahBaris((b) => { const c = [...b]; [c[i], c[i + arah]] = [c[i + arah], c[i]]; return c; });

  return (
    <div className="mt-3 flex flex-col gap-2">
      <h4 className="font-semibold">Pratinjau</h4>
      <p className="text-xs text-base-content/60">
        {terkunci
          ? 'Hiwar ini sudah pernah dijadwalkan: teks dan tokoh bisa diperbaiki, tetapi baris tidak bisa ditambah, dihapus, atau dipindah.'
          : 'Periksa teks dan harakat sebelum menjadwalkan. Baris berlatar kuning diragukan saat ekstraksi dari buku.'}
        {' '}Perubahan baru tersimpan saat kamu menekan Simpan jadwal.
      </p>

      <div className="rounded-box bg-base-200 p-2 flex flex-col gap-1">
        <b className="text-sm">Sisi tokoh</b>
        <p className="text-xs text-base-content/60">Peserta bergantian antara sisi A dan B tiap hari; satu sisi memerankan semua tokohnya.</p>
        {tokoh.map((t) => (
          <div key={t} className="flex items-center justify-between gap-2">
            <span dir="rtl" className="text-lg">{t}</span>
            <div className="join">
              {['A', 'B'].map((x) => (
                <button key={x} type="button" aria-label={`${t} sisi ${x}`} aria-pressed={sisi[t] === x} className={`btn btn-xs join-item ${sisi[t] === x ? 'btn-primary' : 'btn-outline'}`} onClick={() => ubahSisi(t, x)}>{x}</button>
              ))}
            </div>
          </div>
        ))}
        {sisiKosong && <p role="alert" className="text-xs text-error">Sisi A dan B masing-masing butuh minimal satu tokoh.</p>}
      </div>

      {galat && <p role="alert" className="text-xs text-error">{galat}</p>}

      <div>
        {baris.map((b, i) => (
          <div key={i}>
            {awalHari.has(i + 1) && (
              <div className="divider text-xs my-1">Hari {awalHari.get(i + 1).hari} · {awalHari.get(i + 1).tanggal} · baris {awalHari.get(i + 1).dari}–{awalHari.get(i + 1).sampai}</div>
            )}
            <div className={`rounded-box p-2 my-1 ${b.ragu ? 'bg-warning/25 border border-warning' : 'bg-base-200'}`}>
              <div className="flex items-center gap-2">
                <span className="badge badge-sm">{i + 1}</span>
                <input dir="rtl" className="input input-xs w-28" aria-label={`Tokoh baris ${i + 1}`} value={b.peran} onChange={(e) => set(i, { peran: e.target.value })} />
                <span className="badge badge-sm badge-primary">{sisi[b.peran]}</span>
                {!terkunci && (
                  <span className="join ml-auto">
                    <button type="button" className="btn btn-xs join-item" aria-label={`Naikkan baris ${i + 1}`} disabled={i === 0} onClick={() => geser(i, -1)}>↑</button>
                    <button type="button" className="btn btn-xs join-item" aria-label={`Turunkan baris ${i + 1}`} disabled={i === baris.length - 1} onClick={() => geser(i, 1)}>↓</button>
                    <button type="button" className="btn btn-xs join-item" aria-label={`Tambah baris setelah baris ${i + 1}`} onClick={() => sisip(i)}>+</button>
                    <button type="button" className="btn btn-xs join-item" aria-label={`Hapus baris ${i + 1}`} disabled={baris.length === 1} onClick={() => hapus(i)}>✕</button>
                  </span>
                )}
              </div>
              <textarea dir="rtl" rows={2} className="textarea w-full mt-1 text-xl leading-loose" aria-label={`Teks baris ${i + 1}`} value={b.teks} onChange={(e) => set(i, { teks: e.target.value })} />
              {b.ragu && <p className="text-xs">⚠ {b.ragu}</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
