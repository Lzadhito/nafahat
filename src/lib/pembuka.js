// Layar pembuka (markup di index.html): hadis tentang nafahat, lalu kata نفحات terbang dan menjadi ikon aplikasi.
// Aplikasi dimuat di belakangnya. Ketukan atau tombol apa pun melewati waktu membaca, tetapi animasinya tetap diputar;
// ketukan kedua langsung menutupnya. Tampil lagi saat orang kembali ke aplikasi yang lama berada di latar belakang.
const BACA = 10000 // lama hadis tampil sejak benar-benar terlihat: cukup untuk membaca Arab dan artinya
const MAKS = 8000 // jaringan lambat: sesudah ini aplikasi tampil dengan tanda memuatnya sendiri
const PERGI = 60000 // kembali sesudah selama ini di latar belakang dihitung sebagai membuka aplikasi lagi
/** Letak tulisan نفحات di dalam public/ikon.svg: titik tengah dan lebarnya, sebagai bagian dari sisi ikon. */
const TULISAN = { x: 0.5, y: 0.5, lebar: 0.859 }

/** Selesai begitu hadisnya tergambar dengan font Arabnya. Di HP atau jaringan lambat ini bisa beberapa detik sesudah halaman dibuka. */
const terlihat = async () => {
  await Promise.race([document.fonts.ready, tidur(3000)])
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
}
const tidur = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)))

/** Mulai layar pembuka. Mengembalikan fungsi yang dipanggil saat aplikasi siap ditampilkan. */
export function bukaLayar() {
  const akar = document.documentElement, asli = document.getElementById('pembuka')
  if (!asli) return () => {}
  const salinan = asli.cloneNode(true)
  let siap
  const aplikasiSiap = new Promise((r) => { siap = r })
  if ('pembuka' in akar.dataset) putar(asli, aplikasiSiap)
  else asli.remove()

  let sejak = null
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { sejak = Date.now(); return }
    const lama = sejak === null ? 0 : Date.now() - sejak
    sejak = null
    // Dialog yang terbuka menutupi layar pembuka dan menahan ketukannya, jadi jangan ditumpuk.
    if (lama < PERGI || document.getElementById('pembuka') || document.querySelector('dialog[open]')) return
    const layar = salinan.cloneNode(true)
    document.body.prepend(layar)
    akar.dataset.pembuka = ''
    putar(layar, aplikasiSiap)
  })
  return siap
}

/** Putar layar pembuka sekali: baca hadis, kata menjadi ikon, lalu tutup. */
function putar(layar, aplikasiSiap) {
  const akar = document.documentElement
  const hadis = layar.querySelector('.pembuka-hadis'), kata = layar.querySelector('#pembuka-kata'), ikon = layar.querySelector('#pembuka-ikon')
  const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches
  let lanjut
  const diketuk = new Promise((r) => { lanjut = r })
  let bergerak = false

  const tutup = () => {
    removeEventListener('keydown', ketuk)
    delete akar.dataset.pembuka
    layar.remove()
  }
  const ketuk = () => (bergerak ? tutup() : lanjut())
  layar.addEventListener('click', ketuk)
  addEventListener('keydown', ketuk)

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
    await Promise.race([diketuk, Promise.all([terlihat().then(() => tidur(BACA)), Promise.race([aplikasiSiap, tidur(MAKS)])])])
    bergerak = true
    await jadiIkon()
    await tidur(450)
    if (!layar.isConnected) return
    await gerak(layar, { opacity: [1, 0] }, { duration: tenang ? 0 : 300 })
    if (layar.isConnected) tutup()
  })()
}
