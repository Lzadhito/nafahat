// Keputusan "kapan dan apa" untuk pengingat. Murni: tidak tahu apa pun tentang kanal pengiriman.
// Kanal (kotak keluar salin-pesan, atau Web Push bila nanti dipilih) hanya menerima hasilnya.
import { jamLokal } from './waktu.js'

export const SELANG_BATAS_JAM = 24

const halamanTeks = (h) => (h ? ` (${h})` : '')

/** Pengingat latihan: pada/ sesudah jam ingat lokal, hanya bila ada kartu, belum berlatih hari ini, dan tidak dimatikan. */
export const perluPengingatLatihan = ({ sekarang, zona, jamIngat, ingatAktif, jumlahKartu, sudahBerlatihHariIni }) =>
  !!ingatAktif && jumlahKartu > 0 && !sudahBerlatihHariIni && jamLokal(sekarang, zona) >= jamIngat

/** Pengingat batas setor: satu kali, dalam 24 jam sebelum batas, bila belum setor. */
export const perluPengingatBatas = ({ sekarang, batas, sudahSetor }) => {
  const sisa = Date.parse(batas) - sekarang
  return !sudahSetor && sisa > 0 && sisa <= SELANG_BATAS_JAM * 3600_000
}

/** Pengingat ustadz: paling banyak sekali sehari, pada/ sesudah jam ingatnya, bila ada setoran menunggu. */
export const perluPengingatUstadz = ({ sekarang, zona, jamIngat, ingatAktif, menunggu }) =>
  !!ingatAktif && menunggu > 0 && jamLokal(sekarang, zona) >= jamIngat

// Isi pesan: tidak memuat rincian koreksi (kata, kategori, kesalahan) dan tidak memuat token.
export const isiPesan = {
  penugasan: ({ nama, halaman }) => `Assalamu'alaikum ${nama}. Halaman${halamanTeks(halaman)} sudah ditetapkan untuk setoran pekan ini.`,
  batas: ({ nama, halaman }) => `Assalamu'alaikum ${nama}. Batas setor halaman${halamanTeks(halaman)} tinggal kurang dari sehari.`,
  koreksi: ({ nama }) => `Assalamu'alaikum ${nama}. Koreksi bacaanmu sudah siap dibuka.`,
  latihan: ({ nama, jumlahKartu }) => `Assalamu'alaikum ${nama}. Latihan harianmu menunggu: ${jumlahKartu} kartu, sekitar ${Math.max(1, Math.round(jumlahKartu / 2))} menit.`,
  ustadz: ({ nama, menunggu }) => `Assalamu'alaikum ${nama}. ${menunggu} setoran menunggu dikoreksi.`,
}
