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
  const r = await env.UTAMA.prepare(`
    SELECT 1 FROM koreksi k JOIN setoran s ON s.id = k.setoran_id JOIN penugasan p ON p.id = s.penugasan_id
    WHERE k.status = 'terkirim' AND p.orang_id = ?1 AND (
      k.catatan_rekaman_id = ?2 OR EXISTS (SELECT 1 FROM kartu c WHERE c.koreksi_id = k.id AND c.suara_id = ?2 AND c.dihapus = 0))
    LIMIT 1`).bind(orang.id, rek.id).first()
  return !!r
}

/** Boleh menulis (mengunggah) ke rekaman? Hanya pemilik. */
export const bolehTulisRekaman = (orang, rek) => rek.pemilik === orang.id
