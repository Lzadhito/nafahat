import { bahasa, t } from '../bahasa/index.js'

/** Satu kutipan surat tafsir ({kutip, hlm} dari Tafsīr Ijmāliyy, atau {kutip, ayat} dari Al-Mukhtashar) dengan sumbernya. Al-Mukhtashar hanya pendamping, jadi hurufnya kecil. */
export default function KutipanTafsir(props) {
  const k = props.k
  return <figure><blockquote class={k.hlm ? 'text-lg font-bold leading-relaxed' : 'text-sm leading-relaxed'} lang={bahasa}>{t(k.kutip)}</blockquote><figcaption class={k.hlm ? 'mt-2 text-sm opacity-80' : 'mt-1 text-xs opacity-80'}>{k.hlm ? t('Tafsīr Ijmāliyy 30 Juz, Nur Fajri Romadhon, hlm. {hlm}', { hlm: k.hlm }) : t('Al-Mukhtashar fi Tafsir, ayat {ayat}', { ayat: k.ayat })}</figcaption></figure>
}
