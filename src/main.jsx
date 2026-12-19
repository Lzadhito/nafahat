import { render } from '@solidjs/web'
import App from './App.jsx'
import '@fontsource/amiri-quran/arabic-400.css'
import './styles.css'
import { pasangUkuranArab } from './komponen/Arab.jsx'

pasangUkuranArab()

render(() => <App />, document.getElementById('app'))

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js')
