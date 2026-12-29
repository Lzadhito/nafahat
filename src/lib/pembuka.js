// Layar pembuka (markup di index.html): hadis tentang nafahat, lalu kata نفحات terbang dan menjadi ikon aplikasi.
// Aplikasi dimuat di belakangnya. Ketukan atau tombol apa pun langsung menutupnya.
const BACA = 3500 // lama hadis tampil sejak halaman dibuka
const MAKS = 8000 // jaringan lambat: sesudah ini aplikasi tampil dengan tanda memuatnya sendiri
/** Letak tulisan نفحات di dalam public/ikon.svg: titik tengah dan lebarnya, sebagai bagian dari sisi ikon. */
const TULISAN = { x: 0.5, y: 0.344, lebar: 0.762 }

const tidur = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)))

/** Mulai layar pembuka. Mengembalikan fungsi yang dipanggil saat aplikasi siap ditampilkan. */
export function bukaLayar() {
  const akar = document.documentElement, layar = document.getElementById('pembuka')
  if (!layar || !('pembuka' in akar.dataset)) { layar?.remove(); return () => {} }
  const hadis = layar.querySelector('.pembuka-hadis'), kata = document.getElementById('pembuka-kata'), ikon = document.getElementById('pembuka-ikon')
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches
  let siap
  const aplikasiSiap = new Promise((r) => { siap = r })

  const tutup = () => {
    removeEventListener('keydown', tutup)
    delete akar.dataset.pembuka
    layar.remove()
    try { sessionStorage.setItem('nafahat-pembuka', '1') } catch { /* penyimpanan ditutup: layar ini tampil lagi lain kali */ }
  }
  layar.addEventListener('click', tutup)
  addEventListener('keydown', tutup)

  const gerak = (el, bingkai, o) => el.animate(bingkai, { fill: 'both', easing: 'ease-in-out', ...o }).finished
  const jadiIkon = () => {
    if (tenang) return Promise.all([gerak(hadis, { opacity: [1, 0] }, { duration: 200 }), gerak(ikon, { opacity: [0, 1] }, { duration: 200 })])
    const asal = kata.getBoundingClientRect(), tuju = ikon.getBoundingClientRect()
    const terbang = kata.cloneNode(true)
    terbang.removeAttribute('id')
    const wadah = document.createElement('div')
    wadah.className = 'pembuka-arab arab-quran pembuka-terbang'
    wadah.lang = 'ar'
    wadah.setAttribute('aria-hidden', 'true')
    wadah.append(terbang)
    layar.append(wadah)
    const w = wadah.getBoundingClientRect()
    wadah.style.left = `${asal.left + (asal.width - w.width) / 2}px`
    wadah.style.top = `${asal.top + (asal.height - w.height) / 2}px`
    kata.style.visibility = 'hidden'
    const dx = tuju.left + tuju.width * TULISAN.x - (asal.left + asal.width / 2)
    const dy = tuju.top + tuju.height * TULISAN.y - (asal.top + asal.height / 2)
    return Promise.all([
      gerak(hadis, { opacity: [1, 0] }, { duration: 350 }),
      gerak(wadah, { transform: ['none', `translate(${dx}px, ${dy}px) scale(${(tuju.width * TULISAN.lebar) / asal.width})`] }, { duration: 750 }),
      gerak(ikon, { opacity: [0, 1], transform: ['scale(.7)', 'none'] }, { duration: 400, delay: 450, easing: 'ease-out' }),
      gerak(wadah, { opacity: [1, 0] }, { duration: 200, delay: 700 }),
    ])
  }

  ;(async () => {
    await Promise.all([tidur(BACA - performance.now()), Promise.race([aplikasiSiap, tidur(MAKS)])])
    if (!layar.isConnected) return
    await jadiIkon()
    await tidur(450)
    if (!layar.isConnected) return
    await gerak(layar, { opacity: [1, 0] }, { duration: tenang ? 0 : 300 })
    tutup()
  })()
  return siap
}
