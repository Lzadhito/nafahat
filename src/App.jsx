import { For, Match, onSettled, Show, Switch } from 'solid-js'
import { galatMasuk, mulaiSesi, saya, siap } from './api.js'
import { bagianJalur, jalur, lembar, pergi, tabAktif, tabUntuk } from './rute.js'
import { bisaTampilMurid, peranTampil, setTampilMurid, tampilMurid } from './lib/tampilan.js'
import Akun from './layar/Akun.jsx'
import BukuKoreksi from './layar/BukuKoreksi.jsx'
import HariIni from './layar/HariIni.jsx'
import Kelas from './layar/Kelas.jsx'
import KoreksiHasil from './layar/KoreksiHasil.jsx'
import KoreksiUstadz from './layar/KoreksiUstadz.jsx'
import Latihan from './layar/Latihan.jsx'
import Masuk from './layar/Masuk.jsx'
import Mufradat, { AturMufradat } from './layar/Mufradat.jsx'
import MufradatPelajaran from './layar/MufradatPelajaran.jsx'
import MufradatPilih from './layar/MufradatPilih.jsx'
import MufradatSumber from './layar/MufradatSumber.jsx'
import PeriksaMatn from './layar/PeriksaMatn.jsx'
import Setor from './layar/Setor.jsx'
import Uji from './layar/Uji.jsx'

const IKON = {
  '/': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>,
  '/koreksi': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h11a3 3 0 0 1 3 3v13H7a3 3 0 0 1-3-3z" /><path d="M8 9h6M8 13h4" /></svg>,
  '/kata': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 5a2 2 0 0 1 2-2h12v15H6a2 2 0 0 0-2 2z" /><path d="M4 20a2 2 0 0 0 2 1h12v-3M9 8h5M9 11h3" /></svg>,
  '/kelas': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20a6 6 0 0 0-2-4.5" /></svg>,
}

/** Admin yang juga murid bisa beralih tampilan; pindah ke Hari ini karena tab bisa berubah. */
function PilihTampilan() {
  const pilih = (murid) => { setTampilMurid(murid); pergi('/') }
  return (
    <div class="join" role="group" aria-label="Tampilan">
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
              <header class="mb-3 flex items-center justify-between">
                <h1 class="merek text-2xl">Nafahat</h1>
                <div class="flex min-w-0 items-center gap-2">
                  <Show when={bisaTampilMurid(orang())}><PilihTampilan /></Show>
                  <button class="btn btn-sm btn-ghost min-w-0 rounded-full border border-base-300" onClick={() => pergi('/akun')} aria-label="Akun dan pengaturan"><span class="truncate">{orang().nama}</span> ⚙︎</button>
                </div>
              </header>
              <main>
                <Switch fallback={<HariIni />}>
                  <Match when={jalur() === '/koreksi'}><BukuKoreksi /></Match>
                  <Match when={jalur() === '/kata'}><Mufradat /></Match>
                  <Match when={bagianJalur()[0] === 'kelas' && tabUntuk(peranTampil()).some((m) => m.j === '/kelas')}><Kelas segmen={bagianJalur()[1]} /></Match>
                </Switch>
              </main>
              <Show when={tabUntuk(peranTampil()).length > 1}>
                <nav class="dock pb-[env(safe-area-inset-bottom)]">
                  <For each={tabUntuk(peranTampil())}>{(m) => (
                    <button class={tabAktif(jalur(), m.j) ? 'dock-active' : ''} onClick={() => pergi(m.j)}>{IKON[m.j]()}<span class="dock-label">{m.t}</span></button>
                  )}</For>
                </nav>
              </Show>
            </div>
          }>{(info) => (
            <Lembar info={info()}>
              <Switch>
                <Match when={jalur() === '/setor'}><Setor /></Match>
                <Match when={jalur() === '/latihan'}><Latihan /></Match>
                <Match when={jalur() === '/akun'}><Akun /></Match>
                <Match when={jalur() === '/uji'}><Uji /></Match>
                <Match when={bagianJalur()[0] === 'kata' && bagianJalur()[1] === 'belajar'}><MufradatPelajaran id={bagianJalur()[2]} /></Match>
                <Match when={jalur() === '/kata/pilih'}><MufradatPilih /></Match>
                <Match when={jalur() === '/kata/atur'}><AturMufradat selesai={() => pergi('/kata')} /></Match>
                <Match when={jalur() === '/kata/sumber'}><MufradatSumber /></Match>
                <Match when={bagianJalur()[0] === 'koreksi'}><KoreksiHasil id={bagianJalur()[1]} /></Match>
                <Match when={bagianJalur()[0] === 'ustadz'}><KoreksiUstadz id={bagianJalur()[2]} /></Match>
                <Match when={bagianJalur()[0] === 'kelas'}><PeriksaMatn id={bagianJalur()[2]} /></Match>
              </Switch>
            </Lembar>
          )}</Show>
        )}
      </Show>
    </Show>
  )
}
