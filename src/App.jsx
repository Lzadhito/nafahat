import { For, Match, onSettled, Show, Switch } from 'solid-js'
import { baruMasuk, galatMasuk, mulaiSesi, saya, setBaruMasuk, setGalatMasuk, siap } from './api.js'
import { bagianJalur, BERANDA, jalur, juzJalur, lembar, momenJalur, salatJalur, shalatJalur, pergi, perluMasuk, pilihanJalur, singgahanJalur, tabAktif, tabUntuk } from './rute.js'
import { perluPindah } from './lib/pindah.js'
import { kenalanTampil } from './lib/kenalan.js'
import { t } from './bahasa/index.js'
import BukaAmplop from './komponen/BukaAmplop.jsx'
import PasangAplikasi from './komponen/PasangAplikasi.jsx'
import TombolTeman from './komponen/TombolTeman.jsx'
import PemberitahuanTeman from './komponen/PemberitahuanTeman.jsx'
import { belumTahu } from './lib/temanData.js'
import Teman, { TulisSurat } from './layar/Teman.jsx'
import Akun from './layar/Akun.jsx'
import Beranda from './layar/Beranda.jsx'
import Masuk from './layar/Masuk.jsx'
import Mufradat, { AturMufradat } from './layar/Mufradat.jsx'
import MufradatKenal from './layar/MufradatKenal.jsx'
import MufradatPelajaran from './layar/MufradatPelajaran.jsx'
import MufradatPilih from './layar/MufradatPilih.jsx'
import MufradatSumber from './layar/MufradatSumber.jsx'
import Shalat, { BacaAyat, Bekal, PilihSurahSalat, SuratSurah } from './layar/Shalat.jsx'
import Pindah from './layar/Pindah.jsx'
import { adeganAsal } from './lib/sirah/ayat.js'
import Sirah from './layar/Sirah.jsx'
import SirahPeta from './layar/SirahPeta.jsx'
import SirahSumber from './layar/SirahSumber.jsx'
import SirahSurat from './layar/SirahSurat.jsx'
import Tilawah from './layar/Tilawah.jsx'
import SirahSehari, { SirahMomen } from './layar/SirahSehari.jsx'
import TilawahPaham from './layar/TilawahSalat.jsx'
import TilawahJuz from './layar/TilawahJuz.jsx'
import TilawahPilih from './layar/TilawahPilih.jsx'
import TilawahPilihan from './layar/TilawahPilihan.jsx'
import TilawahSinggahan from './layar/TilawahSinggahan.jsx'
import TilawahSumber from './layar/TilawahSumber.jsx'
import TilawahSurat from './layar/TilawahSurat.jsx'
import TilawahUlang from './layar/TilawahUlang.jsx'

const IKON = {
  // Mufradat: huruf غ dari Baloo Bhaijaan 2 Bold (SIL OFL 1.1), disimpan sebagai garis luar supaya sama di semua HP.
  '/kata': () => <svg viewBox="-5.07 -0.5 20 20" class="size-5" fill="currentColor" aria-hidden="true"><path d="M3.31 9.66Q4.11 9.38 5.04 9.2Q5.98 9.02 6.97 9.02Q7.69 9.02 8.09 9.37Q8.49 9.71 8.49 10.51Q8.49 10.71 8.47 10.87Q8.45 11.03 8.4 11.26Q6.17 11.26 4.87 11.65Q3.56 12.04 3 12.69Q2.44 13.34 2.44 14.16Q2.44 15.23 3.24 15.79Q4.04 16.35 5.46 16.35Q6.67 16.35 7.52 16.02Q8.36 15.69 9.07 15.14Q9.39 15.44 9.63 15.78Q9.87 16.12 9.87 16.71Q9.87 17.26 9.49 17.68Q9.11 18.11 8.45 18.4Q7.79 18.7 6.99 18.85Q6.19 19 5.35 19Q3.65 19 2.45 18.43Q1.25 17.86 0.62 16.81Q0 15.76 0 14.34Q0 12.88 0.76 11.72Q1.51 10.57 2.97 10.05ZM3.11 11.03Q2.06 10.44 1.54 9.55Q1.01 8.66 1.01 7.6Q1.01 6.44 1.52 5.61Q2.03 4.79 2.93 4.34Q3.82 3.9 4.98 3.9Q5.84 3.9 6.48 4.13Q7.12 4.36 7.49 4.77Q7.86 5.18 7.86 5.76Q7.86 6.23 7.68 6.56Q7.49 6.9 7.26 7.1Q6.97 6.83 6.49 6.62Q6.01 6.4 5.34 6.4Q4.45 6.4 3.96 6.83Q3.47 7.26 3.49 7.97Q3.5 8.59 3.97 9.01Q4.43 9.43 5.07 9.61ZM4.87 2.63Q4.29 2.63 3.92 2.27Q3.56 1.9 3.56 1.32Q3.56 0.73 3.92 0.36Q4.29 0 4.87 0Q5.48 0 5.83 0.36Q6.17 0.73 6.17 1.32Q6.17 1.9 5.83 2.27Q5.48 2.63 4.87 2.63Z" /></svg>,
  // Sirah: jalan berkelok dengan dua pemberhentian.
  '/sirah': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="5.5" r="2.5" /><path d="M8 18.5h7.5a3.25 3.25 0 0 0 0-6.5h-7a3.25 3.25 0 0 1 0-6.5H16" /></svg>,
  // Tilawah: surat dalam amplop.
  '/tilawah': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18v13H3zM3 7l9 7 9-7" /></svg>,
}

/** Lembar layar penuh: judul + tombol tutup di atas, tanpa tab bawah. */
function Lembar(props) {
  return (
    <div class="lembar kertas mx-auto min-h-dvh max-w-xl">
      <header class="kepala-lembar sticky top-0 z-30 flex items-center gap-2 di-biru bg-secondary px-2">
        <button class="btn btn-ghost btn-circle" aria-label={t('Tutup')} onClick={() => pergi(props.info.induk)}>✕</button>
        <h1 class="font-semibold">{props.info.judul}</h1>
      </header>
      <main class="p-3">{props.children}</main>
    </div>
  )
}

/** Ajakan untuk yang belajar tanpa akun: progresnya hanya ada di perangkat ini. */
function AjakMasuk() {
  return (
    <div class="card mt-6 bg-base-200" data-ajak-masuk><div class="card-body gap-2 p-4">
      <p class="text-sm">{t('Progresmu hanya tersimpan di perangkat ini. Masuk supaya tidak hilang dan bisa dilanjutkan di perangkat lain.')}</p>
      <button class="btn btn-sm self-start" onClick={() => pergi('/masuk')}>{t('Masuk')}</button>
    </div></div>
  )
}

export default function App() {
  onSettled(() => { mulaiSesi() })
  const tanpaAkun = () => { setGalatMasuk(null); if (perluMasuk(jalur())) pergi('/sirah') }
  return (
    <Show when={jalur() !== BERANDA} fallback={<Beranda />}>
    <Show when={siap()} fallback={<div class="p-8 text-center"><span class="loading loading-dots" /></div>}>
      <Show when={saya() || !(galatMasuk() || perluMasuk(jalur()))} fallback={<Masuk galat={galatMasuk()} tanpaAkun={tanpaAkun} />}>
        {/* Masuk, keluar, atau berganti akun memasang ulang layar, supaya isinya dimuat untuk pemilik yang baru. */}
        <Show when={saya()?.id ?? 'tanpa-akun'} keyed>{(_pemilik) => (
        <Show when={!perluPindah()} fallback={<Pindah />}>
          <Show when={lembar(jalur())} fallback={
            <div class="mx-auto flex min-h-dvh max-w-xl flex-col pt-[max(.75rem,env(safe-area-inset-top))]">
              <header class="di-biru mb-3 flex items-center justify-between gap-2 px-4">
                <h1 class="flex shrink-0 items-center gap-2"><img src="/nafahat-arab.svg" alt="Nafahat" class="-my-[3px] h-[42px]" /></h1>
                <TombolTeman />
                <Show when={saya()} fallback={<button class="btn btn-sm btn-ghost rounded-full border border-primary/45" onClick={() => pergi('/masuk')}>{t('Masuk')}</button>}>
                  <button class="btn btn-sm btn-ghost min-w-0 shrink rounded-full border border-primary/45" onClick={() => pergi('/akun')} aria-label={t('Akun dan pengaturan')}><span class="truncate">{saya()?.nama}</span> ⚙︎</button>
                </Show>
              </header>
              <main class="kertas surat flex-1 p-4 pb-28">
                <Switch fallback={<Sirah />}>
                  <Match when={jalur() === '/kata'}><Mufradat /></Match>
                  <Match when={jalur() === '/tilawah'}><Tilawah /></Match>
                  <Match when={bagianJalur()[0] === 'teman'}><Teman /></Match>
                </Switch>
                <Show when={!saya() && !kenalanTampil() && bagianJalur()[0] !== 'teman'}><AjakMasuk /></Show>
              </main>
              <nav class="dock pb-[env(safe-area-inset-bottom)]">
                <For each={tabUntuk()}>{(m) => (
                  <button class={tabAktif(jalur(), m.j) ? 'dock-active' : ''} onClick={() => pergi(m.j)}>{IKON[m.j]()}<span class="dock-label">{m.t}</span>
                    <Show when={m.beta}><span class="badge badge-warning badge-xs absolute top-1 left-1/2 ml-2 font-extrabold">{t('BETA')}</span></Show>
                  </button>
                )}</For>
              </nav>
            </div>
          }>{(info) => (
            <Lembar info={info()}>
              <Switch>
                <Match when={jalur() === '/akun'}><Akun /></Match>
                <Match when={bagianJalur()[0] === 'teman' && bagianJalur()[1] === 'tulis' && bagianJalur()[2]} keyed>{(id) => <TulisSurat id={id} />}</Match>
                <Match when={bagianJalur()[0] === 'kata' && bagianJalur()[1] === 'belajar' && bagianJalur()[2]} keyed>{(id) => <MufradatPelajaran id={id} />}</Match>
                <Match when={jalur() === '/kata/shalat'}><Shalat /></Match>
                <Match when={jalur() === '/kata/shalat/bekal'}><Bekal /></Match>
                <Match when={jalur() === '/kata/shalat/pilih'}><PilihSurahSalat /></Match>
                <Match when={shalatJalur(jalur())?.a && jalur()} keyed>{(j) => <BacaAyat {...shalatJalur(j)} />}</Match>
                <Match when={shalatJalur(jalur())?.s && jalur()} keyed>{(j) => <SuratSurah {...shalatJalur(j)} />}</Match>
                <Match when={jalur() === '/kata/pilih'}><MufradatPilih /></Match>
                <Match when={jalur() === '/kata/kenal'}><MufradatKenal /></Match>
                <Match when={jalur() === '/kata/atur'}><AturMufradat selesai={() => pergi('/kata')} /></Match>
                <Match when={jalur() === '/kata/sumber'}><MufradatSumber /></Match>
                <Match when={momenJalur(jalur()) === null}><SirahSehari /></Match>
                <Match when={momenJalur(jalur())} keyed>{(id) => <SirahMomen id={id} />}</Match>
                <Match when={salatJalur(jalur())} keyed>{(n) => <TilawahPaham no={n} />}</Match>
                <Match when={jalur() === '/sirah/sumber'}><SirahSumber /></Match>
                <Match when={bagianJalur()[0] === 'sirah' && !bagianJalur()[2] && bagianJalur()[1]} keyed>{(id) => <SirahPeta id={id} />}</Match>
                <Match when={bagianJalur()[0] === 'sirah' && bagianJalur()[2] && jalur()} keyed>{(j) => <SirahSurat id={j.split('/')[2]} no={Number(j.split('/')[3])} hal={Number(j.split('/')[4]) || 0} />}</Match>
                <Match when={jalur() === '/tilawah/sumber'}><TilawahSumber /></Match>
                <Match when={jalur() === '/tilawah/pilih'}><TilawahPilih /></Match>
                <Match when={jalur() === '/tilawah/ulang'}><TilawahUlang /></Match>
                <Match when={singgahanJalur(jalur())} keyed>{(x) => <TilawahSinggahan x={x} />}</Match>
                <Match when={juzJalur(jalur())} keyed>{(j) => <TilawahJuz juz={j} />}</Match>
                <Match when={bagianJalur()[0] === 'tilawah' && !bagianJalur()[3] && jalur()} keyed>{(j) => <TilawahPilihan p={pilihanJalur(j)} />}</Match>
                <Match when={bagianJalur()[0] === 'tilawah' && jalur()} keyed>{(j) => <TilawahSurat p={pilihanJalur(j)} a={Number(j.split('/')[4])} asal={adeganAsal(j)} />}</Match>
              </Switch>
            </Lembar>
          )}</Show>
        </Show>
        )}</Show>
        {/* Ditahan selama layar pindahan, supaya amplopnya terbuka tepat ke halaman utama. */}
        <Show when={baruMasuk() && !perluPindah()}><BukaAmplop selesai={() => setBaruMasuk(false)} /></Show>
        {/* Sekali per akun, hanya di atas tab: tidak memotong pelajaran, amplop masuk, atau perkenalan. */}
        <Show when={belumTahu() && !perluPindah() && !baruMasuk() && !lembar(jalur()) && !kenalanTampil()}><PemberitahuanTeman /></Show>
        <PasangAplikasi tampil={!perluPindah() && !lembar(jalur()) && !kenalanTampil()} />
      </Show>
    </Show>
    </Show>
  )
}
