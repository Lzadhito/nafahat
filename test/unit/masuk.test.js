import { expect, it } from 'vitest'
import { bacaIsianMasuk } from '../../src/lib/masuk.js'

it('mengenali tautan utuh, tautan dalam pesan WhatsApp, dan token saja', () => {
  expect(bacaIsianMasuk('https://nafahat.x.workers.dev/#t=abcDEF_123-xyz')).toEqual({ jenis: 'tautan', token: 'abcDEF_123-xyz' })
  expect(bacaIsianMasuk('Assalamu alaikum, ini tautan Anda: https://a.dev/#t=Tok3nPanjangSekali_99 jangan dibagikan')).toEqual({ jenis: 'tautan', token: 'Tok3nPanjangSekali_99' })
  expect(bacaIsianMasuk('  Tok3nPanjangSekali_99abcd ')).toEqual({ jenis: 'tautan', token: 'Tok3nPanjangSekali_99abcd' })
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
