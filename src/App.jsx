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
  // Mufradat: tulisan كلمة ("kata") dari Baloo Bhaijaan 2 SemiBold (SIL OFL 1.1), disimpan sebagai garis luar supaya sama di semua HP.
  '/kata': () => <svg viewBox="0 -2.5 50.92 25" class="h-5 w-auto" fill="currentColor" aria-hidden="true"><path d="M8.2 15.84 9.53 17.2Q9 17.85 7.98 18.36Q6.96 18.87 5.32 18.87Q2.74 18.87 1.37 17.62Q0 16.38 0 14.17Q0 12.76 0.58 11.74Q1.16 10.72 2.33 9.96Q3.51 9.19 5.29 8.57L8.23 7.52V10.72L5.69 11.57Q4.33 12.02 3.8 12.6Q3.28 13.18 3.28 13.95Q3.28 14.77 3.88 15.21Q4.47 15.64 5.6 15.67Q6.48 15.67 7.17 15.36Q7.86 15.05 8.15 14.63L7.72 16.32V6.93Q7.72 5.6 9.42 5.6Q9.9 5.6 10.34 5.67Q10.78 5.74 11 5.8V14.71Q11 15.73 11.47 16.11Q11.94 16.49 12.73 16.49H13.04V20H12.56Q10.83 20 9.62 19.02Q8.4 18.05 8.2 15.84ZM13.04 20V16.49Q13.24 16.8 13.35 17.24Q13.47 17.68 13.47 18.25Q13.47 18.81 13.35 19.26Q13.24 19.72 13.04 20ZM6.68 3.51Q5.88 3.51 5.4 3.04Q4.92 2.57 4.92 1.75Q4.92 0.96 5.4 0.48Q5.88 0 6.68 0Q7.5 0 7.96 0.48Q8.43 0.96 8.43 1.75Q8.43 2.57 7.96 3.04Q7.5 3.51 6.68 3.51ZM11.09 3.51Q10.3 3.51 9.82 3.03Q9.34 2.55 9.34 1.75Q9.34 0.93 9.82 0.47Q10.3 0 11.09 0Q11.91 0 12.38 0.47Q12.84 0.93 12.84 1.75Q12.84 2.55 12.38 3.03Q11.91 3.51 11.09 3.51ZM12.59 20V16.46H12.96Q13.72 16.46 14.26 16.12Q14.79 15.79 15.16 15.25Q15.53 14.71 15.79 14.17Q16.61 12.48 17.51 11.27Q18.42 10.07 19.5 9.45Q20.59 8.83 21.98 8.83Q23.45 8.83 24.58 9.48Q25.71 10.13 26.42 11.32Q27.13 12.5 27.36 14.03Q27.55 15.28 28.13 15.88Q28.71 16.49 30.21 16.49H30.3V20H30.16Q28.91 20 27.96 19.58Q27.02 19.15 26.44 18.3Q25.86 17.45 25.69 16.24L26.51 16.89Q26.25 18.19 25.13 19.08Q24.02 19.97 22.04 19.97Q20.79 19.97 19.7 19.6Q18.61 19.24 17.86 18.54Q17.11 17.85 16.8 16.92L17.43 17.4Q16.8 18.5 15.71 19.25Q14.63 20 13.01 20ZM22.26 16.66Q23.2 16.66 23.78 16.2Q24.36 15.73 24.36 14.94Q24.36 14.26 24.12 13.62Q23.88 12.98 23.35 12.59Q22.83 12.19 22.01 12.19Q20.91 12.19 20.13 13.04Q19.35 13.89 18.81 15.11Q19.41 15.84 20.33 16.25Q21.24 16.66 22.26 16.66ZM30.3 20V16.49Q30.5 16.8 30.61 17.24Q30.72 17.68 30.72 18.25Q30.72 18.81 30.61 19.26Q30.5 19.72 30.3 20ZM29.84 20V16.49H30.33Q30.89 16.49 31.36 16.31Q31.82 16.12 32.11 15.67Q32.39 15.22 32.39 14.37L32.33 1.13Q32.59 1.07 33.06 0.99Q33.52 0.91 34.06 0.91Q35.79 0.91 35.79 2.38L35.73 14.4Q35.73 15.22 36 15.69Q36.27 16.15 36.72 16.32Q37.17 16.49 37.68 16.49H38.22V20H37.77Q36.55 20 35.67 19.59Q34.79 19.18 34.3 18.47Q33.8 17.77 33.75 16.89H34.29Q34.26 17.68 33.82 18.4Q33.38 19.12 32.56 19.56Q31.74 20 30.58 20ZM38.22 20V16.49Q38.42 16.8 38.53 17.24Q38.64 17.68 38.64 18.25Q38.64 18.81 38.53 19.26Q38.42 19.72 38.22 20ZM47.3 15.22Q47.3 16.44 46.55 17.34Q45.8 18.25 44.57 18.84Q43.34 19.43 41.87 19.72Q40.4 20 38.95 20H37.77V16.49H39.04Q40.37 16.49 41.49 16.24Q42.6 15.98 43.27 15.6Q43.93 15.22 43.93 14.91Q43.93 14.46 43.56 13.82Q43.2 13.18 42.63 12.45Q42.07 11.71 41.4 10.99Q40.74 10.27 40.08 9.63Q39.43 9 38.95 8.57Q38.84 8.18 38.78 7.78Q38.73 7.38 38.73 6.9Q38.73 6.48 38.77 6.17Q38.81 5.86 38.93 5.43L47.86 1.36Q48.12 1.22 48.47 1.13Q48.83 1.05 49.14 1.05Q49.76 1.05 50.13 1.37Q50.5 1.7 50.69 2.25Q50.89 2.8 50.92 3.51L41.27 7.84L41.58 6.82Q42.18 7.24 42.94 7.96Q43.71 8.68 44.47 9.58Q45.23 10.47 45.88 11.44Q46.53 12.42 46.92 13.38Q47.3 14.34 47.3 15.22Z" /></svg>,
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
