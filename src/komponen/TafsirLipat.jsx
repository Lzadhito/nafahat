import { t } from '../bahasa/index.js'

/**
 * Tafsir pendamping (Al-Mukhtashar) satu ayat, terlipat dan sengaja kecil: rujukan utamanya Tafsir Ijmaliyy.
 * props: n (nomor ayat), isi.
 */
export default function TafsirLipat(props) {
  return (
    <details class="tafsir-lipat">
      <summary><span>{t('Baca Al-Mukhtashar ayat {n}', { n: props.n })}</span></summary>
      <p class="whitespace-pre-line text-start text-xs leading-relaxed opacity-80" lang="id">{props.isi}</p>
    </details>
  )
}
