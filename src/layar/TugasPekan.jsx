import { namaAyat } from '../lib/surah.js';
import { tampilWaktu } from '../lib/pekan.js';
import { repo } from '../repo.js';
import { useData } from '../useData.js';
import { Kartu, Muat, useApp } from '../ui.jsx';
import Perekam from './Perekam.jsx';

const hariSabtu = (tanggal) => new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${tanggal}T00:00:00Z`));
const teks = (kata) => kata.map((k) => k.teks).join(' ');

// Tugas rekaman mingguan peserta: baca ayat tanpa harakat dan rekam. Teks berharakat baru tampil setelah dikoreksi.
export default function TugasPekan() {
  const { me, versi, refresh } = useApp();
  const s = useData(() => repo.bacaTugas(me.id), [me.id, versi]);

  return (
    <Muat s={s}>{(t) => (
      <Kartu>
        <h3 className="font-semibold">Tugas minggu ini: rekam bacaan</h3>
        {!t.ayat && <p>Ayat untuk minggu ini belum siap. Ustadz belum memeriksa ayat; cek lagi nanti.</p>}
        {t.ayat && (
          <>
            <p className="text-sm text-base-content/60" data-testid="rujukan">{namaAyat(t.ayat)}</p>
            <p className="arab" lang="ar" data-testid="ayat-tanpa-harakat">{teks(t.ayat.kata)}</p>
            {!t.rekaman && (
              <>
                <p className="text-sm">Baca ayat di atas dengan harakat yang kamu yakini benar, lalu rekam. Disarankan selesai hari <b>{hariSabtu(t.sabtu)}</b>; masih diterima sampai kelas berikutnya ({tampilWaktu(t.ditutup, me.zona)}).</p>
                <Perekam milik="tugas" labelKirim="Kirim rekaman" kirim={async (url) => { await repo.kirimRekaman(me.id, { audio: url, pekan: t.pekan }); refresh(); }} />
              </>
            )}
            {t.rekaman && (
              <>
                <div role="status" className="alert alert-success alert-soft">✓ Rekaman terkirim. {t.koreksi.length ? 'Ustadz sudah memberi catatan.' : 'Menunggu catatan ustadz.'}</div>
                <audio className="w-full" controls src={t.rekaman.audio} aria-label="Rekamanmu" />
              </>
            )}
            {t.koreksi.length > 0 && (
              <>
                <h4 className="font-semibold mt-2">Catatan dari ustadz</h4>
                {t.koreksi.map((k) => (
                  <div key={k.id} className="chat chat-start">
                    <div className="chat-bubble flex flex-col gap-2">
                      {k.isi && <span>{k.isi}</span>}
                      {k.audio && <audio className="w-full min-w-48" controls src={k.audio} aria-label="Catatan suara ustadz" />}
                    </div>
                  </div>
                ))}
                <p className="text-xs text-base-content/60">Ayat dengan harakat, untuk dibandingkan dengan bacaanmu:</p>
                <p className="arab" lang="ar" data-testid="ayat-berharakat">{teks(t.berharakat)}</p>
              </>
            )}
          </>
        )}
      </Kartu>
    )}</Muat>
  );
}
