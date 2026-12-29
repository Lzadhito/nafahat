import { t } from '../bahasa/index.js'

/** Satu kutipan surat tafsir ({kutip, hlm} dari Tafsīr Ijmāliyy, atau {kutip, ayat} dari Al-Mukhtashar) dengan sumbernya. */
export default function KutipanTafsir(props) {
  const k = props.k
  return <figure><blockquote class="text-lg font-bold leading-relaxed" lang="id">{k.kutip}</blockquote><figcaption class="mt-2 text-sm opacity-80">{k.hlm ? t('Tafsīr Ijmāliyy 30 Juz, Nur Fajri Romadhon, hlm. {hlm}', { hlm: k.hlm }) : t('Al-Mukhtashar fi Tafsir, ayat {ayat}', { ayat: k.ayat })}</figcaption></figure>
}
