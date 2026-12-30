import { For, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'
import { teksPilihan } from '../lib/tilawah/perjalanan.js'
import { Arab } from './AyatKata.jsx'

/**
 * Satu soal singgahan: kalimat buku, lalu tiga ayat dengan teks Arab dan terjemahannya. props: soal (dari soalSinggahan), surah (Map surah → data), pilih, jawab(nomor),
 * nilai: tampilkan benar atau salahnya sesudah dijawab.
 */
export default function SoalTafsir(props) {
  const rupa = (p) => {
    if (props.pilih == null) return ''
    if (!props.nilai) return props.pilih === p.jawab ? 'pilihan-aktif' : ''
    return p.jawab === props.soal.benar ? 'pilihan-benar' : props.pilih === p.jawab ? 'pilihan-salah' : ''
  }
  return (
    <div class="space-y-3">
      <blockquote class="tilawah-surat text-lg font-bold leading-relaxed" lang="id">{props.soal.kutip}<span class="mt-2 block text-sm font-normal opacity-80">{t('Tafsīr Ijmāliyy 30 Juz, Nur Fajri Romadhon, hlm. {hlm}', { hlm: props.soal.hlm })}</span></blockquote>
      <h2 class="text-xl">{t('Ayat mana yang dibicarakan kalimat ini?')}</h2>
      <For each={props.soal.pilihan}>{(p, i) => { const x = teksPilihan(p, props.surah.get(p.s).ayat[p.a - 1]); return (
        <button type="button" style={{ '--i': i() }} class={`btn pilihan tafsir-pilihan h-auto min-h-14 w-full justify-start py-3 text-start font-semibold leading-snug ${rupa(p)}`} data-jawab={p.jawab} aria-pressed={props.pilih === p.jawab} disabled={props.nilai && props.pilih != null} onClick={() => props.jawab(p.jawab)}>
          <span class="w-full"><span class="mb-1 block font-normal" lang="ar" dir="rtl"><Arab class="text-2xl leading-[1.8]">{x.ar}</Arab></span><span class="block text-sm font-normal leading-normal" lang="id">{x.arti}</span><Show when={props.nilai && props.pilih != null}><span class="mt-1 block text-sm">{namaSurah(p.s)} {p.a}</span></Show></span>
        </button>
      ) }}</For>
    </div>
  )
}
