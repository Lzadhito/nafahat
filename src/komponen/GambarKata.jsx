import { Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { gambarKata } from '../lib/mufradat/gambar.js'

const LISENSI = 'CC BY 2.0'

/** Foto benda yang disebut sebuah kata; tidak tampil bila katanya tidak bergambar. props: kunci, kecil, pilihan (tanpa nama pemotret), class. */
export default function GambarKata(props) {
  return (
    <Show when={gambarKata(props.kunci)}>{(f) => (
      <figure class={`foto-kata ${props.kecil ? 'kecil' : ''} ${props.class ?? ''}`} data-gambar-kata={props.kunci}>
        <img src={f().src} alt="" width="720" height="450" />
        <Show when={!props.kecil && !props.pilihan}><figcaption><a href={f().url} target="_blank" rel="noopener">{t('Foto: {oleh}', { oleh: f().oleh })}</a>{` · ${LISENSI}`}</figcaption></Show>
      </figure>
    )}</Show>
  )
}
