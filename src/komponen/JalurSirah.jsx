import { For, Show } from 'solid-js'
import { t } from '../bahasa/index.js'

/** Enam bagian sebagai jalan: bagian yang sudah tamat bertanda ✓, bagian sekarang berwarna lain. */
export default function JalurSirah(props) {
  return (
    <div class="flex items-center" role="img" aria-label={t('Bagian {no} dari {jumlah} sedang kamu baca', { no: props.kini + 1, jumlah: props.bagian.length })}>
      <For each={props.bagian}>{(b, i) => (
        <>
          <Show when={i() > 0}><span class={`h-1 flex-1 rounded-full ${props.bagian[i() - 1].usai ? 'bg-primary' : 'bg-base-300'}`} /></Show>
          <span aria-hidden="true" class={`grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold ${b.usai ? 'border-primary bg-primary text-primary-content' : i() === props.kini ? 'border-secondary bg-secondary text-secondary-content' : 'border-base-300 bg-base-100'}`}>{b.usai ? '✓' : i() + 1}</span>
        </>
      )}</For>
    </div>
  )
}
