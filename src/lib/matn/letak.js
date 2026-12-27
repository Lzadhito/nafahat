import { t } from '../../bahasa/index.js'
/** Letak butir yang tidak bernomor di kitab (basmalah, pembuka "•", khatimah). */
export const TANPA_NOMOR = '•'
export const labelLetak = (letak) => (letak === 'Judul' ? t('Judul subbab') : letak === TANPA_NOMOR ? t('Tanpa nomor') : t('Nomor {letak}', { letak }))
