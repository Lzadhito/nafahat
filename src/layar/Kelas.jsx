import { For, Match, Switch } from 'solid-js'
import { saya } from '../api.js'
import { pergi, segmenKelas } from '../rute.js'
import AdminMatn from './AdminMatn.jsx'
import AdminPeserta from './AdminPeserta.jsx'
import { Laporan } from './AdminPesan.jsx'
import Penugasan from './Penugasan.jsx'

/** Lembar "Kelola kelas" (dibuka dari tab Matn) untuk ustadz dan admin: penugasan pekan, orang, matn, dan laporan dalam satu layar bersegmen. */
export default function Kelas(props) {
  const segmen = () => segmenKelas(saya().peran)
  const aktif = () => (segmen().some((s) => s.k === props.segmen) ? props.segmen : segmen()[0].k)
  return (
    <div class="space-y-3">
      <div role="tablist" class="tabs tabs-box sticky z-10 grid" style={{ top: 'calc(3.5rem + env(safe-area-inset-top))', 'grid-template-columns': `repeat(${segmen().length}, minmax(0, 1fr))` }}>
        <For each={segmen()}>{(s) => (
          <button role="tab" class={`tab ${aktif() === s.k ? 'tab-active' : ''}`} onClick={() => pergi(`/kelas/${s.k}`)}>{s.t}</button>
        )}</For>
      </div>
      <Switch>
        <Match when={aktif() === 'pekan'}><Penugasan /></Match>
        <Match when={aktif() === 'orang'}><AdminPeserta /></Match>
        <Match when={aktif() === 'matn'}><AdminMatn /></Match>
        <Match when={aktif() === 'laporan'}><Laporan /></Match>
      </Switch>
    </div>
  )
}
