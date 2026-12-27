import { render } from '@solidjs/web'
import { muatBahasa } from './bahasa/muat.js'
import './styles.css'

// Kamus harus siap sebelum modul aplikasi dijalankan, karena sebagian teksnya disusun saat modul dimuat.
await muatBahasa()
const [{ default: App }, { pasangUkuranArab }] = await Promise.all([import('./App.jsx'), import('./komponen/Arab.jsx')])

pasangUkuranArab()

render(() => <App />, document.getElementById('app'))

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js')
