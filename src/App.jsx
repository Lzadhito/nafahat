import { For, Match, onSettled, Show, Switch } from 'solid-js'
import { galatMasuk, mulaiSesi, saya, siap } from './api.js'
import { bagianJalur, jalur, lembar, pergi, tabAktif, tabUntuk } from './rute.js'
import { bisaTampilMurid, setTampilMurid, tampilMurid } from './lib/tampilan.js'
import Akun from './layar/Akun.jsx'
import BukuKoreksi from './layar/BukuKoreksi.jsx'
import CekBacaan from './layar/CekBacaan.jsx'
import HariIni from './layar/HariIni.jsx'
import Kelas from './layar/Kelas.jsx'
import KoreksiHasil from './layar/KoreksiHasil.jsx'
import KoreksiUstadz from './layar/KoreksiUstadz.jsx'
import Latihan from './layar/Latihan.jsx'
import Masuk from './layar/Masuk.jsx'
import Mufradat, { AturMufradat } from './layar/Mufradat.jsx'
import MufradatKenal from './layar/MufradatKenal.jsx'
import MufradatPelajaran from './layar/MufradatPelajaran.jsx'
import MufradatPilih from './layar/MufradatPilih.jsx'
import MufradatSumber from './layar/MufradatSumber.jsx'
import PeriksaMatn from './layar/PeriksaMatn.jsx'
import Setor from './layar/Setor.jsx'
import Uji from './layar/Uji.jsx'

const IKON = {
  // Matn: kitab terbuka.
  '/': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 6c-2-1.5-5-2-8-1.5v14c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-14C17 4 14 4.5 12 6z" /><path d="M12 6v14" /></svg>,
  // Mufradat: huruf ع dari Baloo Bhaijaan 2 SemiBold (SIL OFL 1.1), disimpan sebagai garis luar supaya sama di semua HP.
  '/kata': () => <svg viewBox="-4.43 -1.5 20 20" class="size-5" fill="currentColor" aria-hidden="true"><path d="M3.85 6.51Q4.74 6.22 5.85 6.02Q6.96 5.81 8.08 5.81Q8.8 5.81 9.18 6.16Q9.56 6.51 9.56 7.27Q9.56 7.46 9.54 7.64Q9.51 7.82 9.47 8.03Q6.96 8.03 5.4 8.5Q3.85 8.97 3.14 9.77Q2.43 10.57 2.43 11.61Q2.43 12.96 3.4 13.67Q4.38 14.38 6.07 14.38Q7.57 14.38 8.56 13.94Q9.56 13.51 10.3 12.88Q10.61 13.17 10.88 13.52Q11.14 13.87 11.14 14.44Q11.14 14.99 10.71 15.47Q10.28 15.94 9.55 16.28Q8.82 16.62 7.89 16.81Q6.96 17 5.96 17Q4.12 17 2.78 16.38Q1.44 15.75 0.72 14.58Q0 13.41 0 11.8Q0 10.13 0.88 8.83Q1.75 7.53 3.4 6.96ZM3.66 7.95Q2.45 7.38 1.79 6.38Q1.12 5.37 1.12 4.1Q1.12 2.85 1.67 1.93Q2.22 1.01 3.24 0.51Q4.25 0 5.58 0Q6.49 0 7.21 0.25Q7.93 0.51 8.36 0.94Q8.8 1.37 8.8 1.97Q8.8 2.43 8.6 2.77Q8.39 3.11 8.18 3.32Q7.78 2.96 7.2 2.72Q6.62 2.47 5.86 2.47Q4.74 2.47 4.14 3.02Q3.55 3.57 3.57 4.44Q3.57 5.24 4.18 5.78Q4.78 6.32 5.67 6.51Z" /></svg>,
}

/** Admin yang juga murid bisa beralih tampilan; kembali ke layar utama karena isinya bisa berubah. */
function PilihTampilan() {
  const pilih = (murid) => { setTampilMurid(murid); pergi('/') }
  return (
    <div class="join shrink-0" role="group" aria-label="Tampilan">
      <button class={`btn btn-xs join-item ${tampilMurid() ? 'btn-primary' : 'btn-ghost border border-base-300'}`} aria-pressed={tampilMurid()} onClick={() => pilih(true)}>Murid</button>
      <button class={`btn btn-xs join-item ${tampilMurid() ? 'btn-ghost border border-base-300' : 'btn-primary'}`} aria-pressed={!tampilMurid()} onClick={() => pilih(false)}>Admin</button>
    </div>
  )
}

/** Lembar layar penuh: judul + tombol tutup di atas, tanpa tab bawah. */
function Lembar(props) {
  return (
    <div class="lembar mx-auto min-h-dvh max-w-xl">
      <header class="kepala-lembar sticky top-0 z-30 flex items-center gap-2 border-b-2 border-base-300 bg-base-100/95 px-2 backdrop-blur">
        <button class="btn btn-ghost btn-circle" aria-label="Tutup" onClick={() => pergi(props.info.induk)}>✕</button>
        <h1 class="font-semibold">{props.info.judul}</h1>
      </header>
      <main class="p-3">{props.children}</main>
    </div>
  )
}

export default function App() {
  onSettled(() => { mulaiSesi() })
  return (
    <Show when={siap()} fallback={<div class="p-8 text-center"><span class="loading loading-dots" /></div>}>
      <Show when={saya()} fallback={<Masuk galat={galatMasuk()} />}>
        {(orang) => (
          <Show when={lembar(jalur())} fallback={
            <div class="mx-auto max-w-xl p-3 pb-24 pt-[max(.75rem,env(safe-area-inset-top))]">
              <header class="mb-3 flex items-center justify-between gap-2">
                <h1 class="merek text-2xl">Nafahat</h1>
                <div class="flex min-w-0 items-center gap-2">
                  <Show when={bisaTampilMurid(orang())}><PilihTampilan /></Show>
                  <button class="btn btn-sm btn-ghost min-w-0 shrink rounded-full border border-base-300" onClick={() => pergi('/akun')} aria-label="Akun dan pengaturan"><span class="truncate">{orang().nama}</span> ⚙︎</button>
                </div>
              </header>
              <main>
                <Switch fallback={<HariIni />}>
                  <Match when={jalur() === '/kata'}><Mufradat /></Match>
                </Switch>
              </main>
              <nav class="dock pb-[env(safe-area-inset-bottom)]">
                <For each={tabUntuk()}>{(m) => (
                  <button class={tabAktif(jalur(), m.j) ? 'dock-active' : ''} onClick={() => pergi(m.j)}>{IKON[m.j]()}<span class="dock-label">{m.t}</span></button>
                )}</For>
              </nav>
            </div>
          }>{(info) => (
            <Lembar info={info()}>
              <Switch>
                <Match when={jalur() === '/setor'}><Setor /></Match>
                <Match when={bagianJalur()[0] === 'cek'}><CekBacaan id={bagianJalur()[1]} /></Match>
                <Match when={jalur() === '/latihan'}><Latihan /></Match>
                <Match when={jalur() === '/akun'}><Akun /></Match>
                <Match when={jalur() === '/uji'}><Uji /></Match>
                <Match when={bagianJalur()[0] === 'kata' && bagianJalur()[1] === 'belajar'}><MufradatPelajaran id={bagianJalur()[2]} /></Match>
                <Match when={jalur() === '/kata/pilih'}><MufradatPilih /></Match>
                <Match when={jalur() === '/kata/kenal'}><MufradatKenal /></Match>
                <Match when={jalur() === '/kata/atur'}><AturMufradat selesai={() => pergi('/kata')} /></Match>
                <Match when={jalur() === '/kata/sumber'}><MufradatSumber /></Match>
                <Match when={jalur() === '/koreksi'}><BukuKoreksi /></Match>
                <Match when={bagianJalur()[0] === 'koreksi'}><KoreksiHasil id={bagianJalur()[1]} /></Match>
                <Match when={bagianJalur()[0] === 'ustadz'}><KoreksiUstadz id={bagianJalur()[2]} /></Match>
                <Match when={bagianJalur()[0] === 'kelas' && bagianJalur()[2]}><PeriksaMatn id={bagianJalur()[2]} /></Match>
                <Match when={bagianJalur()[0] === 'kelas'}><Kelas segmen={bagianJalur()[1]} /></Match>
              </Switch>
            </Lembar>
          )}</Show>
        )}
      </Show>
    </Show>
  )
}
