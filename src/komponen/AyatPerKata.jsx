import { For } from 'solid-js'
import ISI from '../../data/beranda.json'
import { bahasa } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { Arab } from './AyatKata.jsx'

const K = ISI.kata

/** Satu ayat yang diartikan per kata. */
export default function AyatPerKata() {
  return (
  <figure class="beranda-ayat text-center">
    <div class="flex flex-wrap justify-center gap-x-1.5 gap-y-4 sm:gap-x-5" dir="rtl">
      <For each={K.ar}>{(ar, i) => (
        <span class="grid justify-items-center gap-2"><Arab class="text-3xl leading-relaxed sm:text-4xl sm:leading-relaxed">{ar}</Arab><span class="arti" dir="ltr" style={{ '--i': i() }}>{K.arti[bahasa][i()]}</span></span>
      )}</For>
    </div>
    <figcaption class="mt-4"><b class="block text-lg">{K.terjemah[bahasa]}</b><span class="text-sm opacity-80">{namaSurah(K.surah)} {K.a}</span></figcaption>
  </figure>
)
}
