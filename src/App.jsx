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
  // Mufradat: dua kartu kata. Digambar sebagai garis, bukan huruf, supaya tidak bergantung pada font perangkat.
  '/kata': () => <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><rect x="9.5" y="4" width="11" height="15.5" rx="2" transform="rotate(10 15 11.75)" /><path d="M6 6.5l-1.9.6a2 2 0 0 0-1.3 2.5l2.9 9a2 2 0 0 0 1.800 1.400" /></svg>,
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
