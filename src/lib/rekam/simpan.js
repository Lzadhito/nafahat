import { t } from '../../bahasa/index.js'
// Penyimpanan rekaman di HP (IndexedDB) sampai server mengonfirmasi rekaman utuh.
// Potongan disimpan sebagai ArrayBuffer (bukan Blob) karena Blob di IndexedDB Safari pernah bermasalah.

const NAMA_DB = 'nafahat-rekam'

let dbJanji
export function bukaDb(idb = globalThis.indexedDB) {
  if (dbJanji) return dbJanji
  dbJanji = new Promise((ok, gagal) => {
    const req = idb.open(NAMA_DB, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      db.createObjectStore('rekaman', { keyPath: 'id' })
      const s = db.createObjectStore('segmen', { keyPath: ['rekamanId', 'bagian', 'urut'] })
      s.createIndex('rekamanId', 'rekamanId')
    }
    req.onsuccess = () => ok(req.result)
    req.onerror = () => gagal(req.error)
  })
  return dbJanji
}
export const _setelUlang = () => { dbJanji = undefined }

const tx = async (stores, mode, fn) => {
  const db = await bukaDb()
  return new Promise((ok, gagal) => {
    const trx = db.transaction(stores, mode)
    let hasil
    Promise.resolve(fn(trx)).then((h) => { hasil = h })
    trx.oncomplete = () => ok(hasil)
    trx.onerror = () => gagal(trx.error)
    trx.onabort = () => gagal(trx.error ?? new Error(t('Transaksi IndexedDB dibatalkan')))
  })
}
const req = (r) => new Promise((ok, gagal) => { r.onsuccess = () => ok(r.result); r.onerror = () => gagal(r.error) })

/**
 * @typedef {{id:string, cara:'A'|'B', status:'merekam'|'terhenti'|'siap'|'mengirim'|'terkirim'|'gagal',
 *   dibuat:string, bagian:{format:string, durasiMs:number}[], info?:object, galat?:string}} MetaRekaman
 */

/** @param {MetaRekaman} meta */
export const simpanMeta = (meta) => tx(['rekaman'], 'readwrite', (t) => { t.objectStore('rekaman').put(meta) })
export const ambilMeta = (id) => tx(['rekaman'], 'readonly', (t) => req(t.objectStore('rekaman').get(id)))
export const daftarMeta = () => tx(['rekaman'], 'readonly', (t) => req(t.objectStore('rekaman').getAll()))

/** Simpan segmen dan meta dalam satu transaksi supaya keduanya tidak pernah tidak sinkron. */
export const tambahSegmen = (meta, bagian, urut, data) =>
  tx(['rekaman', 'segmen'], 'readwrite', (t) => {
    t.objectStore('segmen').put({ rekamanId: meta.id, bagian, urut, data })
    t.objectStore('rekaman').put(meta)
  })

/** Isi rekaman per bagian, segmen disambung berurutan. */
export async function isiBagian(id) {
  const semua = await tx(['segmen'], 'readonly', (t) => req(t.objectStore('segmen').index('rekamanId').getAll(id)))
  semua.sort((a, b) => a.bagian - b.bagian || a.urut - b.urut)
  const per = []
  for (const s of semua) (per[s.bagian] ??= []).push(new Uint8Array(s.data))
  return per.map((daftar) => {
    const isi = new Uint8Array(daftar.reduce((n, x) => n + x.byteLength, 0))
    let o = 0
    for (const x of daftar) { isi.set(x, o); o += x.byteLength }
    return isi
  })
}

export async function jumlahSegmen(id, bagian) {
  const semua = await tx(['segmen'], 'readonly', (t) => req(t.objectStore('segmen').index('rekamanId').getAll(id)))
  return semua.filter((s) => s.bagian === bagian).length
}

export const hapusSegmen = (id) =>
  tx(['segmen'], 'readwrite', async (t) => {
    const kunci = await req(t.objectStore('segmen').index('rekamanId').getAllKeys(id))
    for (const k of kunci) t.objectStore('segmen').delete(k)
  })

export const hapusRekaman = async (id) => {
  await hapusSegmen(id)
  await tx(['rekaman'], 'readwrite', (t) => { t.objectStore('rekaman').delete(id) })
}
