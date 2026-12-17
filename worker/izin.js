// Aturan akses (rencana bagian 3). Satu tempat, dipakai semua rute, diuji per peran.
// Pembatasan berlaku di sumber data: rute memanggil fungsi ini sebelum membaca isi apa pun.

export const adalah = (orang, peran) => orang.peran.includes(peran)

/**
 * Boleh membaca isi (audio, metadata) sebuah rekaman?
 * - Pemilik: selalu.
 * - Ustadz: rekaman setoran yang sudah utuh.
 * - Peserta pemilik setoran: suara/catatan ustadz yang terlampir pada koreksi yang SUDAH terkirim.
 * - Admin: tidak, kecuali ia juga pemilik atau ustadz. Peran admin saja tidak memberi jalan.
 */
export async function bolehBacaRekaman(env, orang, rek) {
  if (rek.pemilik === orang.id) return true
  if (rek.jenis === 'setoran') return adalah(orang, 'ustadz') && rek.status === 'utuh'
  // Suara ustadz (penjelasan/catatan): aturan untuk peserta ditambah di fase 4.
  return false
}

/** Boleh menulis (mengunggah) ke rekaman? Hanya pemilik. */
export const bolehTulisRekaman = (orang, rek) => rek.pemilik === orang.id
