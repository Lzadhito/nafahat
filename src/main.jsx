import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.jsx';
import { siap } from './repo.js';

siap.then(() => createRoot(document.getElementById('root')).render(<App />));
