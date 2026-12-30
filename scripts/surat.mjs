/** Lewati surat dan doa sebelum belajar di uji e2e. */
export async function lewatiSurat(p) {
  await p.getByRole('button', { name: 'Bismillah, buka suratnya' }).click()
  await p.getByRole('button', { name: 'Mulai belajar', exact: true }).click()
  await p.locator('[data-surat-belajar]').waitFor({ state: 'detached' })
}
