import { expect, it } from 'vitest'
import { pecahPotongan } from '../../src/lib/rekam/antrean.js'
it('pecahPotongan membagi 1,2 MB menjadi 3 potongan 512 KB', () => {
  const p = pecahPotongan(new Uint8Array(1200 * 1024))
  expect(p.map((x) => x.byteLength)).toEqual([524288, 524288, 180224])
})
