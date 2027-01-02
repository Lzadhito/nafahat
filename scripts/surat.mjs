/** Lewati surat dan doa sebelum belajar di uji e2e. Pelajarannya tampil sendiri sesaat sesudah surat dibuka. */
export async function lewatiSurat(p) {
  await p.getByRole('button', { name: 'Bismillah, buka suratnya' }).click()
  await p.getByRole('button', { name: 'Lanjut ke pelajaran' }).click()
  await p.locator('[data-surat-belajar]').waitFor({ state: 'detached' })
}
