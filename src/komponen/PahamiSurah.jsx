import { For, Show } from 'solid-js'
import { Arab } from './AyatKata.jsx'

/** Bacaan "Pahami Surah": ayat, terjemahannya, dan kutipan tafsir ringkas. */
export function BacaanPahami(props) {
  return (
    <div class="space-y-4">
      <For each={props.soal.bacaan.ayat}>{(a) => (
        <div class="card bg-base-100 p-4 text-center">
          <p class="leading-loose" dir="rtl" lang="ar"><Arab class="text-3xl leading-loose">{a.ar}</Arab></p>
          <p class="mt-2">{a.arti}</p>
          <p class="mt-1 text-sm opacity-70">{a.potongan ? 'Potongan ' : ''}{a.surah ?? props.soal.nama} ayat {a.a}</p>
        </div>
      )}</For>
      <blockquote class="text-lg font-bold" data-kutipan-pahami>{props.soal.bacaan.kutipan}</blockquote>
      <p class="text-sm opacity-70">Tafsīr Ijmāliyy, Nur Fajri Romadhon, hlm. {props.soal.bacaan.hlm}</p>
    </div>
  )
}

/** Penutup sesi: pesan surah dan pengulangan berjaraknya. */
export function HasilPahami(props) {
  return (
    <div class="space-y-4">
      <div class="rounded-box bg-primary p-6 text-center text-primary-content"><h2 class="text-3xl font-black">Pesan {props.surah.nama}</h2></div>
      <ul class="space-y-3">
        <For each={props.surah.pesan}>{(x) => <li class="border-b-2 border-base-300 pb-3"><b>{x.ayat}.</b> {x.isi}</li>}</For>
      </ul>
      <p><Show when={props.salah} fallback={<b>Semua soal langsung tepat.</b>}><b>{props.salah} soal belum tepat</b> dan akan lebih sering muncul.</Show> Soal ini muncul lagi sendiri di antara latihan mufradat, makin jarang bila kamu makin ingat.</p>
      <p class="text-xs opacity-70">Soal dan rangkuman disusun dengan bantuan AI. Kutipan tafsir disalin apa adanya dari bukunya.</p>
      <button class="btn btn-primary w-full" onClick={() => props.lanjut()}>Lanjut</button>
    </div>
  )
}
