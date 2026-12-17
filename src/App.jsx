import { For, Match, onSettled, Show, Switch } from 'solid-js'
import { galatMasuk, mulaiSesi, saya, siap } from './api.js'
import { bagianJalur, jalur, menuUntuk, pergi } from './rute.js'
import AdminMatn from './layar/AdminMatn.jsx'
import AdminPesan from './layar/AdminPesan.jsx'
import AdminPeserta from './layar/AdminPeserta.jsx'
import Penugasan from './layar/Penugasan.jsx'
import PeriksaMatn from './layar/PeriksaMatn.jsx'
import Setor from './layar/Setor.jsx'
import Antrean from './layar/Antrean.jsx'
import Beranda from './layar/Beranda.jsx'
import BukuKoreksi from './layar/BukuKoreksi.jsx'
import KoreksiHasil from './layar/KoreksiHasil.jsx'
import KoreksiUstadz from './layar/KoreksiUstadz.jsx'
import Latihan from './layar/Latihan.jsx'
import Masuk from './layar/Masuk.jsx'
import Pengaturan from './layar/Pengaturan.jsx'
import Uji from './layar/Uji.jsx'

export default function App() {
  onSettled(() => { mulaiSesi() })
  return (
    <Show when={siap()} fallback={<div class="p-8 text-center"><span class="loading loading-dots" /></div>}>
      <Show when={saya()} fallback={<Masuk galat={galatMasuk()} />}>
        {(orang) => (
          <div class="mx-auto max-w-xl p-3 pb-24">
            <header class="mb-3 flex items-center justify-between">
              <h1 class="text-xl font-bold">Nafahat</h1>
              <span class="badge badge-outline">{orang().nama}</span>
            </header>
            <main>
              <Switch fallback={<Beranda />}>
                <Match when={jalur() === '/pengaturan'}><Pengaturan /></Match>
                <Match when={jalur() === '/admin/peserta'}><AdminPeserta /></Match>
                <Match when={jalur() === '/admin/pesan'}><AdminPesan /></Match>
                <Match when={jalur() === '/admin/matn'}><AdminMatn /></Match>
                <Match when={jalur().startsWith('/admin/matn/')}><PeriksaMatn id={bagianJalur()[2]} /></Match>
                <Match when={jalur() === '/setor'}><Setor /></Match>
                <Match when={jalur() === '/ustadz/penugasan'}><Penugasan /></Match>
                <Match when={jalur() === '/latihan'}><Latihan /></Match>
                <Match when={jalur() === '/buku'}><BukuKoreksi /></Match>
                <Match when={jalur().startsWith('/koreksi/')}><KoreksiHasil id={bagianJalur()[1]} /></Match>
                <Match when={jalur() === '/ustadz/antrean'}><Antrean /></Match>
                <Match when={jalur().startsWith('/ustadz/koreksi/')}><KoreksiUstadz id={bagianJalur()[2]} /></Match>
                <Match when={jalur() === '/uji'}><Uji /></Match>
              </Switch>
            </main>
            <nav class="dock dock-sm">
              <For each={menuUntuk(orang().peran)}>{(m) => (
                <button class={jalur() === m.j ? 'dock-active' : ''} onClick={() => pergi(m.j)}><span class="dock-label">{m.t}</span></button>
              )}</For>
            </nav>
          </div>
        )}
      </Show>
    </Show>
  )
}
