/**
 * Menyimpan daftar tanda dari ketukan cepat: satu permintaan pada satu waktu, dan hanya daftar terbaru yang dikirim,
 * supaya jawaban yang datang tidak berurutan tidak menimpa ketukan terakhir.
 * Mengembalikan fungsi simpan(daftar) yang selesai setelah semua kiriman tuntas.
 */
export function antreTanda(kirim, gagal) {
  let berikut = null, jalan = null
  return (daftar) => {
    berikut = { daftar }
    jalan ??= (async () => {
      try {
        while (berikut) { const x = berikut; berikut = null; await kirim(x.daftar) }
      } catch (e) { berikut = null; gagal(e) } finally { jalan = null }
    })()
    return jalan
  }
}
