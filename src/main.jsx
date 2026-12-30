import { render } from '@solidjs/web'
import './lib/pasang.js'
import { mulaiAnalitik } from './lib/analitik.js'
import { muatBahasa } from './bahasa/muat.js'
import { bukaLayar } from './lib/pembuka.js'
import './styles.css'
import './gerak.css'

mulaiAnalitik()
const tutupPembuka = bukaLayar()

// Kamus harus siap sebelum modul aplikasi dijalankan, karena sebagian teksnya disusun saat modul dimuat.
await muatBahasa()
const { default: App } = await import('./App.jsx')

render(() => <App />, document.getElementById('app'))
import('./api.js').then((m) => m.sesiSiap).then(tutupPembuka)

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js')
