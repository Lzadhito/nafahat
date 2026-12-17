import { render } from '@solidjs/web'
import App from './App.jsx'
import './styles.css'

render(() => <App />, document.getElementById('app'))

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js')
