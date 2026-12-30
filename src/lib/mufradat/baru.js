// Kata yang baru saja dipelajari, supaya mushaf bisa menerbangkannya ke tempatnya sekali sesudah pelajaran.
let kunci = new Set()
export const tandaiBaru = (daftar) => { kunci = new Set([...kunci, ...daftar]) }
export const ambilBaru = () => { const k = kunci; kunci = new Set(); return k }
