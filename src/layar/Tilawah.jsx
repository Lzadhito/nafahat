import { For, onSettled, Show } from 'solid-js'
import GambarTafsir from '../komponen/GambarTafsir.jsx'
import { pergi } from '../rute.js'
import { bahasa, t } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { JUZ, jumlahSegel, juzBerikut } from '../lib/tilawah/perjalanan.js'
import { JUMLAH_HALAMAN, jumlahDibaca } from '../lib/tilawah/mushaf.js'
import { dibuka, muatTilawah, perluUlang } from '../lib/tilawah/toko.js'

export const ayatJuz = (j) => `${namaSurah(j.dari[0])} ${j.dari[1]} – ${namaSurah(j.sampai[0])} ${j.sampai[1]}`
/** Rentang singgahan "2:30-37" sebagai "Al-Baqarah 30–37". */
export const ayatSinggahan = (x) => { const [s, r] = x.ayat.split(':'); return `${namaSurah(Number(s))} ${r.replace('-', '–')}` }

/** Tab Tafsir: singgahan berikutnya, lalu 30 juz sebagai satu jalan. */
export default function Tilawah() {
  onSettled(() => { muatTilawah() })
  const kini = () => juzBerikut(dibuka())
  const segel = (j) => jumlahSegel(j.no, dibuka())
  const rupa = (j) => (!j.daftar.length ? '' : segel(j) === j.daftar.length ? 'usai' : j.no === kini()?.no ? 'kini' : 'buka')
  return (
    <div class="space-y-5">
      <Show when={kini()} fallback={
        <div class="card amplop"><div class="card-body tutup-amplop p-4 pb-7"><h2 class="text-2xl">{t('Tiga puluh juz selesai dijelajahi')}</h2><p>{t('Kamu bisa membaca lagi singgahan mana pun.')}</p></div></div>
      }>{(j) => {
        const berikut = () => j().daftar[segel(j())]
        return (
          <div class="card overflow-hidden bg-base-100"><Show when={berikut().id} keyed>{(id) => <GambarTafsir id={id} tahap={1} class="rata" />}</Show><div class="card-body p-4">
            <p class="font-bold">{t('Juz {no} · singgahan {n} dari {jumlah}', { no: j().no, n: berikut().no, jumlah: j().daftar.length })}</p>
            <h2 class="text-2xl" lang={bahasa}>{t(berikut().nama)}</h2>
            <p>{ayatSinggahan(berikut())}</p>
            <div class="flex items-center gap-3" role="img" aria-label={t('{n} dari {jumlah} singgahan selesai', { n: segel(j()), jumlah: j().daftar.length })} data-kemajuan-tafsir>
              <progress class="progress progress-primary flex-1" value={segel(j())} max={j().daftar.length} /><b>{segel(j())}/{j().daftar.length}</b>
            </div>
            <button class="btn btn-primary w-full" onClick={() => pergi(`/tilawah/juz/${j().no}`)}>{segel(j()) ? t('Lanjutkan perjalanan') : t('Mulai perjalanan')}</button>
          </div></div>
        )
      }}</Show>
      <button class="card w-full flex-row items-center justify-between gap-3 bg-base-100 p-3 text-start" data-quest-salat onClick={() => pergi('/kata/shalat')}>
        <span><b>{t('Salatku')}</b><span class="block text-sm">{t('Pahami surah yang kamu baca saat salat')}</span></span><b aria-hidden="true">›</b>
      </button>
      <div class="card bg-base-100 p-3" data-kemajuan-khatam>
        <p class="flex justify-between gap-2"><b>{t('Khatam Al-Qur\'an')}</b><b>{jumlahDibaca(dibuka())}/{JUMLAH_HALAMAN}</b></p>
        <progress class="progress progress-primary my-1 w-full" value={jumlahDibaca(dibuka())} max={JUMLAH_HALAMAN} aria-label={t('Khatam: {n} dari {jumlah} halaman sudah dibaca', { n: jumlahDibaca(dibuka()), jumlah: JUMLAH_HALAMAN })} />
        <p class="text-sm">{jumlahDibaca(dibuka()) === JUMLAH_HALAMAN ? t('Alhamdulillah, semua halaman sudah kamu baca.') : t('Sebelum tiap tafsir, kamu bisa membaca halaman mushafnya dulu.')}</p>
      </div>
      <Show when={perluUlang().length}>
        <button class="card w-full flex-row items-center justify-between gap-3 bg-base-100 p-3 text-start" data-ulang onClick={() => pergi('/tilawah/ulang')}>
          <span><b>{t('Ingat lagi')}</b><span class="block text-sm">{t('{n} soal dari singgahan yang sudah kamu lewati', { n: perluUlang().length })}</span></span><b aria-hidden="true">›</b>
        </button>
      </Show>
      <button class="card w-full flex-row items-center justify-between gap-3 bg-base-100 p-3 text-start" onClick={() => pergi('/tilawah/pilih')}>
        <span><b>{t('Baru selesai tilawah?')}</b><span class="block text-sm">{t('Pahami ayat yang baru kamu baca')}</span></span><b aria-hidden="true">›</b>
      </button>
      <div>
        <h2 class="text-xl">{t('Tiga puluh juz')}</h2>
        <p class="text-sm opacity-70">{t('Mengikuti Tafsīr Ijmāliyy 30 Juz karya Nur Fajri Romadhon.')}</p>
      </div>
      <ol class="sirah-jalan">
        <For each={JUZ}>{(j) => (
          <li class={rupa(j)}>
            <span class="sirah-titik" aria-hidden="true">{j.no}</span>
            <Show when={j.daftar.length} fallback={<div class="px-1 py-1"><b>{t('Juz {no}', { no: j.no })}</b> <Show when={j.no === JUZ.find((x) => !x.daftar.length)?.no}><span class="sirah-cap sirah-k">{t('Segera hadir')}</span></Show><p class="text-sm opacity-70">{ayatJuz(j)}</p></div>}>
              <button class="card w-full bg-base-100 p-3 text-start" onClick={() => pergi(`/tilawah/juz/${j.no}`)}>
                <span class="flex justify-between gap-2"><b>{t('Juz {no}', { no: j.no })}</b><span class="shrink-0 text-sm font-bold">{segel(j)}/{j.daftar.length}</span></span>
                <p class="text-sm">{ayatJuz(j)}</p>
              </button>
            </Show>
          </li>
        )}</For>
      </ol>
      <div class="text-center"><p class="text-sm opacity-70">{t('Pemilihan kutipan dan pembagian singgahan dibantu AI dan belum diperiksa ahli ilmu.')}</p><Show when={bahasa === 'en'}><p class="text-sm opacity-70">{t('Kutipan buku diterjemahkan dari bahasa Indonesia dengan bantuan AI dan belum diperiksa.')}</p></Show><button type="button" class="btn btn-ghost btn-sm" onClick={() => pergi('/tilawah/sumber')}>{t('Sumber tafsir')}</button></div>
    </div>
  )
}
