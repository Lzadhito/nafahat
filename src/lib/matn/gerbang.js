// Gerbang fase 0 (b): bandingkan hasil pencocokan dengan kunci uji rencana bagian 9.
import { kunciKetat, nfc } from './kunci.js'
import { semuaKata } from './cocokkan.js'

export function periksaKunci(hasil, kunci) {
  const kata = semuaKata(hasil)
  const baris = []
  for (const kartu of kunci.kartu) {
    kartu.kata.forEach((k, i) => {
      const harapan = nfc(kartu.bentukBenar[i])
      const ditemukan = kata.filter((x) => x.letak === kartu.letak && kunciKetat(x.gundul) === kunciKetat(k))
      let lolos, catatan
      if (ditemukan.length === 0) { lolos = false; catatan = 'kata tidak ditemukan di letak itu' }
      else if (kartu.ayat) {
        lolos = ditemukan.every((x) => x.status === 'cocok' && x.berharakat === harapan)
        catatan = ditemukan.map((x) => `${x.status}: ${x.berharakat ?? '—'}`).join('; ')
      } else {
        lolos = ditemukan.every((x) => x.berharakat == null && x.status.startsWith('kosong'))
        catatan = ditemukan.map((x) => x.status).join('; ')
      }
      baris.push({ letak: kartu.letak, kata: k, harapan: kartu.ayat ? harapan : '(kosong, jalur cadangan)', lolos, catatan, jumlah: ditemukan.length })
    })
  }
  return { lolos: baris.every((b) => b.lolos), baris }
}
