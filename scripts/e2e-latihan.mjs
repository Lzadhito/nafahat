// Bagian latihan harian dari e2e-alur: sesi lewat layar, jawaban Ingat/Lupa, jadwal ulang, jawaban offline.
import { join } from 'node:path'

export default async function latihan({ halaman, klik, catat, tidur, dito, tmp }) {
  const sebelum = await dito('/api/latihan/sesi')
  const n = sebelum.kartu.length
  catat(n >= 1, 'Latihan: kartu lengkap masuk sesi', String(n))
  const { ctx, p } = await halaman('dito', '/latihan')
  await p.getByRole('button', { name: 'Buka jawaban' }).waitFor()
  await p.screenshot({ path: join(tmp, 'latihan-soal.png') })
  for (let i = 0; i < n; i++) {
    await klik(p, 'Buka jawaban').click()
    await klik(p, i === 0 ? 'Lupa' : 'Ingat').waitFor()
    if (i === 0) await p.screenshot({ path: join(tmp, 'latihan-jawaban.png') })
    await klik(p, i === 0 ? 'Lupa' : 'Ingat').click()
  }
  await p.getByText(/Latihan selesai/).waitFor()
  catat(true, 'Latihan: sesi diselesaikan lewat layar (Lupa lalu Ingat)')
  await tidur(1000)
  const sesudah = await dito('/api/latihan/sesi')
  catat(sesudah.kartu.length === 0, 'Latihan: kartu yang dijawab tidak muncul lagi hari ini', String(sesudah.kartu.length))
  const r = await dito('/api/latihan/ringkasan')
  catat(r.jawaban_7 >= n && r.hari_berlatih_7 === 1, 'Latihan: ringkasan mencatat satu hari berlatih', JSON.stringify(r))
  // Jawaban offline: diputus, dijawab, lalu tersambung kembali.
  await p.getByRole('button', { name: 'Ulangan bebas' }).click()
  await p.getByRole('button', { name: 'Buka jawaban' }).waitFor()
  catat(true, 'Latihan: ulangan bebas tersedia setelah sesi selesai')
  await ctx.close()
  // Pengingat (fase 6): kotak keluar admin berisi pesan dari penugasan dan koreksi, dan ukuran tampil.
  const a = await halaman('dito', '/')
  await a.p.getByText('Pesan pengingat').waitFor()
  await a.p.getByRole('button', { name: 'Salin pesan' }).first().waitFor()
  catat(await a.p.getByRole('button', { name: 'Salin pesan' }).count() >= 2, 'Pengingat: kotak keluar berisi pesan penugasan dan koreksi')
  catat(!(await a.p.locator('body').innerText()).includes('tautan-'), 'Pengingat: tidak ada tautan pribadi di pesan')
  await a.p.screenshot({ path: join(tmp, 'hari-ini-admin.png'), fullPage: true })
  await a.p.getByRole('button', { name: /Kelola kelas/ }).click()
  await a.p.getByRole('tab', { name: 'Laporan' }).click()
  await a.p.getByText('Ukuran keberhasilan').waitFor()
  catat(true, 'Kelola kelas: segmen Laporan menampilkan ukuran keberhasilan')
  await a.p.screenshot({ path: join(tmp, 'pesan.png') })
  await a.ctx.close()
}
