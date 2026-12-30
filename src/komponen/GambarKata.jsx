import { Show } from 'solid-js'
import { gambarKata } from '../lib/mufradat/gambar.js'

/** Gambar benda yang disebut sebuah kata; tidak tampil bila katanya tidak bergambar. props: kunci, kecil, class. */
export default function GambarKata(props) {
  return <Show when={gambarKata(props.kunci)}>{(svg) => <div class={`tafsir-gambar ${props.kecil ? 'kecil diam' : ''} ${props.class ?? ''}`} data-gambar-kata={props.kunci} innerHTML={svg()} />}</Show>
}
