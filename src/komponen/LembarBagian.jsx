import { For, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { BAGIAN } from '../lib/sirah/isi.js'
import { bagianSirah, hasilBagian } from '../lib/sirah/tujuan.js'
import JalurSirah from './JalurSirah.jsx'

/** Lembar sesudah satu bagian tamat: perjalanan yang sudah dilalui, catatan pribadi, lalu tujuan berikutnya. */
export default function LembarBagian(props) {
  const M = () => bagianSirah(props.selesai)
  const b = () => M()[props.i]
  const berikut = () => M()[props.i + 1]
  const catatan = () => b().kisah.filter((k) => props.catatan[k.id])
  return (
    <div class="card gap-3 bg-base-100 p-4" data-lembar-bagian>
      <p class="text-xs font-extrabold opacity-70">{t('Bagian {no} dari {jumlah}', { no: props.i + 1, jumlah: BAGIAN.length })}</p>
      <h2 class="text-2xl text-primary">{hasilBagian(props.i)}</h2>
      <JalurSirah bagian={M()} kini={props.i} />
      <p class="text-sm">{t('Sudah kamu baca {dibaca} dari {total} kisah di bagian ini', { dibaca: b().dibaca, total: b().total })}</p>
      <ol class="space-y-2">
        <For each={b().perjalanan.filter((x) => x.id)}>{(x) => (
          <li class="flex gap-2"><span class="font-extrabold text-primary" aria-hidden="true">✓</span><span class="text-sm leading-snug"><b>{x.judul}.</b> {x.isi}</span></li>
        )}</For>
      </ol>
      <Show when={catatan().length}>
        <div class="space-y-2 border-s-4 border-base-300 ps-3 text-sm">
          <p class="font-extrabold">{t('Apa yang sudah kamu pelajari?')}</p>
          <For each={catatan()}>{(k) => <p>{props.catatan[k.id]}</p>}</For>
        </div>
      </Show>
      <div class="sirah-navi">
        <button type="button" class="btn btn-primary flex-1" onClick={props.lanjut}>
          <Show when={berikut()} fallback={t('Kembali ke peta')}>{t('Tujuan berikutnya: {tujuan}', { tujuan: berikut().tujuan })}</Show>
        </button>
      </div>
    </div>
  )
}
