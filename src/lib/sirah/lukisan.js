// Lukisan domain publik (CC0) di kepala kisah. Daftar dan pasangannya di data/lukisan.json; aturannya di README "Lukisan kisah".
import DATA from '../../../data/lukisan.json' with { type: 'json' }
import { t } from '../../bahasa/index.js'

const lukisan = (kunci) => { const l = DATA.lukisan[kunci]; return { ...l, tempat: t(l.tempat), tahun: t(l.tahun), src: `/lukisan/${kunci}.webp` } }

/** Lukisan satu kisah, atau null bila kisahnya memakai gambar buatan. `malam`: digelapkan; `gelap`: tidak perlu cahaya waktu lagi. */
export function lukisanKisah(id, no) {
  const [kunci, malam] = DATA.kisah[`${id}-${no}`]?.split(':') ?? []
  return kunci ? { ...lukisan(kunci), malam: !!malam, gelap: !!malam || kunci.startsWith('bulan') } : null
}

export const daftarLukisan = () => Object.keys(DATA.lukisan).map(lukisan)
