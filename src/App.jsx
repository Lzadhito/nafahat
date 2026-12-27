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
  // Mufradat: tulisan مفردات dari Baloo Bhaijaan 2 SemiBold (SIL OFL 1.1), disimpan sebagai garis luar supaya sama di semua HP.
  '/kata': () => <svg viewBox="0 -3 64.91 24.5" class="h-5 w-auto" fill="currentColor" aria-hidden="true"><path d="M8.28 15.09Q5.26 15.09 3.45 14.4Q1.64 13.71 0.82 12.41Q0 11.11 0 9.3Q0 7.88 0.4 7.13Q0.81 6.38 1.62 6.38Q1.99 6.38 2.31 6.47Q2.64 6.57 2.82 6.7Q2.73 7.14 2.65 7.66Q2.58 8.19 2.58 8.71Q2.58 10.11 3.2 10.92Q3.82 11.72 5.14 12.06Q6.46 12.4 8.47 12.4Q9.76 12.4 10.95 12.21Q12.14 12.01 13 11.72Q13.86 11.44 14.19 11.18Q14.21 10.44 14.09 9.52Q13.97 8.6 13.78 7.69Q13.58 6.77 13.41 6.05Q13.62 5.9 13.97 5.75Q14.32 5.61 14.74 5.61Q15.35 5.61 15.72 5.95Q16.09 6.29 16.31 7.18Q16.4 7.6 16.47 8.2Q16.55 8.8 16.6 9.43Q16.66 10.07 16.66 10.57Q16.66 11.79 16.29 12.53Q15.92 13.28 14.89 13.82Q13.73 14.43 12 14.76Q10.26 15.09 8.28 15.09ZM6.53 5.7Q5.92 5.7 5.55 5.34Q5.17 4.98 5.17 4.34Q5.17 3.73 5.55 3.36Q5.92 2.99 6.53 2.99Q7.16 2.99 7.52 3.36Q7.88 3.73 7.88 4.34Q7.88 4.98 7.52 5.34Q7.16 5.7 6.53 5.7ZM9.93 5.7Q9.32 5.7 8.95 5.33Q8.58 4.96 8.58 4.34Q8.58 3.71 8.95 3.35Q9.32 2.99 9.93 2.99Q10.57 2.99 10.93 3.35Q11.29 3.71 11.29 4.34Q11.29 4.96 10.93 5.33Q10.57 5.7 9.93 5.7ZM20.85 14.91Q20.13 14.91 19.78 14.66Q19.43 14.41 19.43 13.71L19.34 0.17Q19.52 0.13 19.88 0.07Q20.24 0 20.63 0Q22.03 0 22.03 1.14L21.99 14.74Q21.81 14.78 21.52 14.85Q21.22 14.91 20.85 14.91ZM28.47 14.74Q27.42 14.74 26.48 14.57Q25.55 14.41 24.96 13.98Q24.37 13.56 24.37 12.77Q24.37 12.29 24.53 11.94Q24.69 11.59 24.89 11.42Q25.63 11.7 26.65 11.86Q27.66 12.01 28.67 12.01Q29.39 11.99 30.05 11.87Q30.72 11.75 31.16 11.58Q31.59 11.42 31.59 11.29Q31.55 10.66 31.11 9.9Q30.68 9.15 30 8.37Q29.32 7.6 28.53 6.9Q27.73 6.2 26.94 5.7Q27.14 5.02 27.54 4.55Q27.95 4.08 28.62 4.08Q29.34 4.08 30.1 4.57Q30.85 5.07 31.55 5.88Q32.25 6.7 32.79 7.67Q33.34 8.65 33.67 9.65Q34 10.66 34 11.53Q34 12.42 33.53 13.03Q33.06 13.65 32.27 14.02Q31.48 14.39 30.5 14.56Q29.52 14.74 28.47 14.74ZM38.93 13.89Q38.86 13.19 38.65 12.29Q38.43 11.4 38.12 10.41Q37.82 9.43 37.45 8.43Q37.64 8.21 38.01 8.02Q38.38 7.84 38.91 7.84Q39.56 7.84 39.95 8.22Q40.33 8.6 40.57 9.56Q40.85 10.57 41.04 11.62Q41.22 12.66 41.29 13.73Q41.14 15.76 40.39 17.15Q39.65 18.54 38.47 19.27Q37.29 20 35.81 20Q34.52 20 33.66 19.5Q32.79 19 32.79 17.93Q32.79 17.51 32.97 17.15Q33.14 16.79 33.38 16.57Q33.82 16.9 34.38 17.1Q34.93 17.29 35.46 17.29Q36.99 17.29 37.83 16.41Q38.67 15.52 38.93 13.89ZM42.79 14.74Q41.72 14.74 41.08 14.09Q40.44 13.45 39.89 11.88L40.76 10.37Q41.07 11.44 41.66 11.74Q42.25 12.03 42.99 12.03H43.14V14.74ZM43.14 14.74V12.03Q43.28 12.27 43.36 12.61Q43.45 12.95 43.45 13.38Q43.45 13.82 43.36 14.17Q43.28 14.52 43.14 14.74ZM53.34 14.74Q51.53 14.76 50.15 14.37Q48.78 13.97 47.86 13.28H48.84Q48.28 13.73 47.41 14.06Q46.55 14.39 45.51 14.56Q44.48 14.74 43.38 14.74H42.79V12.03H43.54Q44.08 12.03 44.63 12Q45.17 11.97 45.67 11.9Q46.16 11.83 46.48 11.72L45.94 12.16Q45.35 11.83 44.81 11.03Q44.28 10.22 44.28 9.04Q44.28 7.84 44.81 6.91Q45.35 5.98 46.26 5.45Q47.16 4.91 48.3 4.91Q49.45 4.91 50.36 5.45Q51.27 5.98 51.8 6.92Q52.34 7.86 52.34 9.04Q52.34 9.87 52.07 10.49Q51.81 11.11 51.44 11.52Q51.07 11.92 50.72 12.14L50.2 11.7Q50.9 11.88 51.59 11.95Q52.29 12.03 53.28 12.03H53.8V14.74ZM48.3 11.33Q48.91 11.05 49.4 10.53Q49.89 10.02 49.89 9.17Q49.89 8.45 49.43 7.96Q48.97 7.47 48.3 7.47Q47.66 7.47 47.19 7.96Q46.72 8.45 46.72 9.17Q46.72 10.02 47.22 10.55Q47.71 11.07 48.3 11.33ZM53.8 14.74V12.03Q53.95 12.27 54.04 12.61Q54.13 12.95 54.13 13.38Q54.13 13.82 54.04 14.17Q53.95 14.52 53.8 14.74ZM48.32 3.32Q47.66 3.32 47.27 2.93Q46.88 2.53 46.88 1.88Q46.88 1.24 47.27 0.85Q47.66 0.46 48.32 0.46Q48.95 0.46 49.33 0.85Q49.72 1.24 49.72 1.88Q49.72 2.53 49.33 2.93Q48.95 3.32 48.32 3.32ZM53.45 14.74V12.01H53.73Q54.32 12.01 54.74 11.75Q55.15 11.48 55.44 11.07Q55.72 10.66 55.92 10.24Q56.55 8.91 57.26 7.99Q57.97 7.07 58.81 6.59Q59.65 6.11 60.7 6.11Q61.97 6.11 62.9 6.74Q63.84 7.36 64.38 8.47Q64.91 9.59 64.91 11Q64.91 12.77 63.83 13.74Q62.75 14.72 61 14.72Q60.04 14.72 59.2 14.47Q58.36 14.21 57.71 13.73Q57.05 13.25 56.7 12.62L57.18 12.73Q56.7 13.58 55.86 14.15Q55.02 14.72 53.78 14.74ZM60.92 12.16Q61.64 12.16 62.09 11.8Q62.53 11.44 62.53 10.83Q62.53 10.31 62.35 9.81Q62.16 9.32 61.76 9.02Q61.35 8.71 60.72 8.71Q59.89 8.71 59.28 9.37Q58.67 10.02 58.25 10.96Q58.71 11.53 59.42 11.84Q60.13 12.16 60.92 12.16Z" /></svg>,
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
