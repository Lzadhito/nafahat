import { createSignal, onSettled, Show } from 'solid-js'
import { pergi } from '../rute.js'
import { t } from '../bahasa/index.js'
import SoalTafsir from '../komponen/SoalTafsir.jsx'
import { bunyikan } from '../lib/bunyi.js'
import { catatHari, hariIni } from '../lib/belajar.js'
import { soalSinggahan, surahSinggahan } from '../lib/tilawah/perjalanan.js'
import { catatUlang, muatSurahBanyak, muatTilawah, perluUlang } from '../lib/tilawah/toko.js'
import { Muat } from './TilawahPilihan.jsx'

/** Soal dari singgahan lama yang jatuh tempo, satu per satu. Daftarnya ditetapkan saat layar dibuka. */
export default function TilawahUlang() {
  const [isi, setIsi] = createSignal(null) // { daftar, surah }
  const [gagal, setGagal] = createSignal(false)
  const [no, setNo] = createSignal(0)
  const [pilih, setPilih] = createSignal(null)
  const muat = () => {
    setGagal(false)
    const daftar = perluUlang()
    if (!daftar.length) return pergi('/tilawah')
    muatSurahBanyak(daftar.flatMap(surahSinggahan)).then((surah) => setIsi({ daftar, surah }), () => setGagal(true))
  }
  onSettled(() => { muatTilawah().then(() => queueMicrotask(muat)) })
  const x = () => isi().daftar[no()]
  function jawab(n) {
    if (pilih() != null) return
    const benar = n === x().soal.benar
    setPilih(n); catatUlang(x().id, benar); bunyikan(benar ? 'benar' : 'salah')
  }
  function lanjut() {
    if (no() < isi().daftar.length - 1) { setPilih(null); setNo(no() + 1); return window.scrollTo(0, 0) }
    catatHari('tafsir')
    pergi('/tilawah')
  }
  return (
    <Show when={isi()} fallback={<Muat gagal={gagal()} ulang={muat} />}>{(d) => (
      <div class="space-y-4 px-1">
        <p class="text-sm font-bold opacity-70">{t('Soal {n} dari {jumlah}', { n: no() + 1, jumlah: d().daftar.length })}</p>
        <Show when={x()} keyed>{(s) => <SoalTafsir soal={soalSinggahan(s, hariIni())} surah={d().surah} pilih={pilih()} jawab={jawab} nilai />}</Show>
        <Show when={pilih() != null}>
          <p class="text-center font-bold" role="status" data-umpan>{pilih() === x().soal.benar ? t('Tepat. Soal ini kembali lagi nanti.') : t('Belum tepat. Soal ini kembali besok.')}</p>
          <button class="btn btn-ghost w-full" onClick={() => pergi(`/tilawah/juz/${x().juz}/${x().no}`)}>{t('Baca lagi: {nama}', { nama: t(x().nama) })}</button>
        </Show>
        <div class="sirah-navi tafsir-navi"><button class="btn btn-primary flex-1" disabled={pilih() == null} onClick={lanjut}>{no() < d().daftar.length - 1 ? t('Lanjut') : t('Selesai')}</button></div>
      </div>
    )}</Show>
  )
}
