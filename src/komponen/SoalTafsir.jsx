import { For, Show } from 'solid-js'
import { t } from '../bahasa/index.js'
import { namaSurah } from '../lib/mufradat/jalur.js'

/** Terjemahan satu pilihan; `potong` = bagian ayat yang ditampilkan bila ayatnya panjang. */
const arti = (surah, p) => (p.potong ? `… ${p.potong} …` : surah.get(p.s).ayat[p.a - 1][1])

/**
 * Satu soal singgahan: kalimat buku, lalu tiga ayat. props: soal (dari soalSinggahan), surah (Map surah → data), pilih, jawab(nomor),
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
      <For each={props.soal.pilihan}>{(p, i) => (
        <button type="button" style={{ '--i': i() }} class={`btn pilihan tafsir-pilihan h-auto min-h-14 w-full justify-start py-3 text-start font-semibold leading-snug ${rupa(p)}`} data-jawab={p.jawab} aria-pressed={props.pilih === p.jawab} disabled={props.nilai && props.pilih != null} onClick={() => props.jawab(p.jawab)}>
          <span><span lang="id">{arti(props.surah, p)}</span><Show when={props.nilai && props.pilih != null}><span class="mt-1 block text-sm">{namaSurah(p.s)} {p.a}</span></Show></span>
        </button>
      )}</For>
    </div>
  )
}
