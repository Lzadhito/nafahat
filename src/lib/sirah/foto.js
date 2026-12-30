// Foto tempat asli (domain publik/CC0) di kepala kisah. Daftar dan pasangannya di data/foto-sirah.json; aturannya di README "Foto tempat di Sirah".
import DATA from '../../../data/foto-sirah.json' with { type: 'json' }
import { t } from '../../bahasa/index.js'

const foto = (kunci) => { const f = DATA.foto[kunci]; return { ...f, tempat: t(f.tempat), src: `/sirah-foto/${kunci}.webp` } }

/** Foto satu kisah, atau null bila kisahnya memakai gambar buatan. */
export function fotoKisah(id, no) {
  const kunci = DATA.kisah[`${id}-${no}`]
  return kunci ? foto(kunci) : null
}

export const daftarFoto = () => Object.keys(DATA.foto).map(foto)
