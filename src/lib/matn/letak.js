/** Letak butir yang tidak bernomor di kitab (basmalah, pembuka "•", khatimah). */
export const TANPA_NOMOR = '•'
export const labelLetak = (letak) => (letak === 'Judul' ? 'Judul subbab' : letak === TANPA_NOMOR ? 'Tanpa nomor' : `Nomor ${letak}`)
