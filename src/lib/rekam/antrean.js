import { t } from '../../bahasa/index.js'
// Antrean unggah: memecah tiap bagian rekaman menjadi potongan 512 KB, mengirim hanya
// potongan yang belum diterima server, mengulang yang gagal, lalu menutup rekaman.
// Tidak bergantung pada IndexedDB atau DOM supaya bisa diuji dengan jaringan palsu.

export const UKURAN_POTONGAN = 512 * 1024

const heks = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
export const sha256 = async (data) => heks(await crypto.subtle.digest('SHA-256', data))

export function pecahPotongan(bytes, ukuran = UKURAN_POTONGAN) {
  const hasil = []
  for (let o = 0; o < bytes.byteLength; o += ukuran) hasil.push(bytes.subarray(o, Math.min(o + ukuran, bytes.byteLength)))
  return hasil
}

const tidur = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * @param {object} o
 * @param {string} o.id ID rekaman
 * @param {'A'|'B'} o.cara
 * @param {object} [o.info]
 * @param {'setoran'|'penjelasan'|'catatan'} [o.jenis]
 * @param {{format:string, bytes:Uint8Array, durasiMs?:number}[]} o.bagian isi rekaman per bagian
 * @param {(path:string, init?:RequestInit) => Promise<Response>} o.kirim fetch dengan token sudah terpasang
 * @param {(p:{terkirim:number, total:number}) => void} [o.kemajuan]
 * @param {number} [o.percobaanMaks] percobaan per langkah sebelum menyerah (default 6)
 * @param {(n:number) => number} [o.jeda] ms tunggu sebelum percobaan ke-n
 * @returns {Promise<{utuh:true}>}
 */
export async function unggahRekaman({ id, cara, info, jenis = 'setoran', bagian, kirim, kemajuan, percobaanMaks = 6, jeda = (n) => Math.min(30000, 1000 * 2 ** n), ukuranPotongan = UKURAN_POTONGAN }) {
  const ulang = async (fn) => {
    for (let n = 0; ; n++) {
      try {
        return await fn()
      } catch (e) {
        if (e.tetap || n + 1 >= percobaanMaks) throw e
        await tidur(jeda(n))
      }
    }
  }
  const panggil = async (path, init, terima = [200, 201]) => {
    let res
    try { res = await kirim(path, init) } catch (e) { throw Object.assign(new Error(t('Jaringan: {pesan}', { pesan: e.message })), { tetap: false }) }
    if (terima.includes(res.status)) return res
    const isi = await res.text().catch(() => '')
    // 4xx selain 408/409/422/429 tidak akan berubah dengan mengulang
    const tetap = res.status >= 400 && res.status < 500 && ![408, 409, 422, 429].includes(res.status)
    throw Object.assign(new Error(t('Server {status}: {isi}', { status: res.status, isi })), { tetap, status: res.status, isi })
  }

  const rencana = []
  for (let b = 0; b < bagian.length; b++) {
    const potongan = pecahPotongan(bagian[b].bytes, ukuranPotongan)
    const sidik = await Promise.all(potongan.map((p) => sha256(p)))
    rencana.push({ potongan, sidik, sha256: await sha256(bagian[b].bytes) })
  }
  const total = rencana.reduce((s, r) => s + r.potongan.length, 0)

  await ulang(() => panggil(`/api/rekaman/${id}`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cara, info, jenis }) }))
  const sudah = await ulang(async () => (await panggil(`/api/rekaman/${id}/diterima`)).json())
  const diterima = new Set(sudah.map((r) => `${r.bagian}/${r.nomor}/${r.sha256}`))
  let terkirim = 0
  for (let b = 0; b < rencana.length; b++) {
    for (let n = 0; n < rencana[b].potongan.length; n++) {
      const sidik = rencana[b].sidik[n]
      if (!diterima.has(`${b}/${n}/${sidik}`)) {
        await ulang(() => panggil(`/api/rekaman/${id}/bagian/${b}/potongan/${n}`, {
          method: 'PUT',
          headers: { 'content-type': 'application/octet-stream', 'x-sha256': sidik },
          body: rencana[b].potongan[n],
        }))
      }
      terkirim++
      kemajuan?.({ terkirim, total })
    }
  }
  const ringkas = bagian.map((bg, b) => ({ format: bg.format, jumlah: rencana[b].potongan.length, ukuran: bg.bytes.byteLength, sha256: rencana[b].sha256, sidik: rencana[b].sidik, durasiMs: bg.durasiMs ?? null }))
  const res = await ulang(() => panggil(`/api/rekaman/${id}/selesai`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bagian: ringkas }) }))
  return res.json()
}
