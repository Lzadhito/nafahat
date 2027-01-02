import { For, onSettled, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { kartu } from '../lib/sirah/orang.js'
import { keadaan } from '../lib/sirah/toko.js'

/** Lembar bawah: siapa orang ini, dan di kisah mana saja pembaca sudah bertemu dengannya. */
export default function KartuOrang(props) {
  let dialog
  onSettled(() => { dialog.showModal() })
  const o = props.orang
  const isi = () => kartu(o, keadaan().selesai, props.kisah)
  return (
    <dialog ref={(el) => { dialog = el }} class="modal modal-bottom text-base-content" aria-label={o.nama} onClose={() => props.tutup()} onClick={(e) => { if (e.target === dialog) dialog.close() }}>
      <div class="modal-box kertas mx-auto max-h-[88dvh] max-w-xl space-y-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]" data-kartu-orang>
        <div class="flex items-center gap-4">
          <span class="sirah-segel shrink-0" lang="ar" aria-hidden="true">{o.ar}</span>
          <div><h2 class="text-2xl text-primary">{o.nama}</h2><Show when={o.gelar}><p class="text-sm">{o.gelar}</p></Show></div>
        </div>
        <p class="text-lg leading-relaxed">{o.siapa}</p>
        <Show when={isi().kelak}><p class="text-lg leading-relaxed" data-kelak>{isi().kelak}</p></Show>
        <div>
          <h3>{t('Kamu bertemu dengannya di')}</h3>
          <ul>
            <For each={isi().kisah}>{(k) => (
              <li><Show when={!k.dibaca} fallback={<span class="inline-block py-1.5">{k.nama} <span class="opacity-70">{t('(sedang dibaca)')}</span></span>}><a class="link inline-block py-1.5" href={`#${k.jalur}`} onClick={() => props.rujuk()}>{k.nama}</a></Show></li>
            )}</For>
          </ul>
          <Show when={isi().sisa}><p class="text-sm opacity-70">{t('Masih ada {n} kisah lagi tentangnya.', { n: isi().sisa })}</p></Show>
        </div>
        <p class="flex flex-wrap gap-x-3 text-sm"><For each={o.sumber}>{(s) => <a class="link inline-block py-1.5" href={s.tautan} target="_blank" rel="noreferrer">{s.t}</a>}</For></p>
        <button type="button" class="btn btn-primary w-full" onClick={() => dialog.close()}>{t('Lanjut membaca')}</button>
      </div>
    </dialog>
  )
}
