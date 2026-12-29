import { gambarTafsir } from '../lib/tilawah/gambar.js'

/** Gambar satu singgahan. props: id, tahap (0 = sebelum membaca, n = halaman bacaan ke-n), diam (tanpa gerakan, untuk gambar kecil), class. */
export default function GambarTafsir(props) {
  const svg = gambarTafsir(props.id)
  return svg && <div class={`tafsir-gambar ${props.diam ? 'diam' : ''} ${props.class ?? ''}`} data-t={props.tahap ?? 0} data-gambar={props.id} innerHTML={svg} />
}
