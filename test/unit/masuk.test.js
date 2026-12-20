import { expect, it } from 'vitest'
import { bacaIsianMasuk } from '../../src/lib/masuk.js'

it('mengenali tautan utuh, tautan dalam pesan WhatsApp, dan token saja', () => {
  expect(bacaIsianMasuk('https://nafahat.x.workers.dev/#t=contoh-token-uji')).toEqual({ jenis: 'tautan', token: 'contoh-token-uji' })
  expect(bacaIsianMasuk('Assalamu alaikum, ini tautan Anda: https://a.dev/#t=contoh-token-uji-pesan jangan dibagikan')).toEqual({ jenis: 'tautan', token: 'contoh-token-uji-pesan' })
  expect(bacaIsianMasuk('  contoh-token-uji-panjang ')).toEqual({ jenis: 'tautan', token: 'contoh-token-uji-panjang' })
})
it('mengenali kode masuk dengan atau tanpa tanda hubung, huruf kecil pun', () => {
  expect(bacaIsianMasuk('ABCD-2345')).toEqual({ jenis: 'kode', kode: 'ABCD2345' })
  expect(bacaIsianMasuk('abcd 2345')).toEqual({ jenis: 'kode', kode: 'ABCD2345' })
})
it('mengembalikan null untuk isian yang belum lengkap', () => {
  expect(bacaIsianMasuk('')).toBeNull()
  expect(bacaIsianMasuk('ABC')).toBeNull()
  expect(bacaIsianMasuk('halo apa kabar')).toBeNull()
})
