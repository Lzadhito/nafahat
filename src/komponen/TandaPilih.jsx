import { t } from '../bahasa/index.js'

/** Kaki kartu pilihan yang berisi ayat: lingkaran pilih dan ajakannya, supaya kartunya tidak dikira bacaan. props: aktif, teks (pengganti ajakan sesudah dinilai). */
export default function TandaPilih(props) {
  return <span class="tanda-pilih"><i aria-hidden="true">{props.aktif ? '✓' : ''}</i>{props.teks ?? (props.aktif ? t('Pilihanmu') : t('Pilih ayat ini'))}</span>
}
