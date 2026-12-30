/** Lewati surat dan doa sebelum belajar di uji e2e. `tombol` = pilihan di layar doa. */
export async function lewatiSurat(p, tombol = 'Mulai belajar') {
  await p.getByRole('button', { name: 'Bismillah, buka suratnya' }).click()
  await p.getByRole('button', { name: tombol, exact: true }).click()
  await p.locator('[data-surat-belajar]').waitFor({ state: 'detached' })
}
