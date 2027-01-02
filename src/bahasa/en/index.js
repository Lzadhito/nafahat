import ANTARMUKA from './antarmuka.json' with { type: 'json' }
import AYAT from './ayat.json' with { type: 'json' }
import PAHAMI from './pahami.json' with { type: 'json' }
import SERVER from './server.json' with { type: 'json' }
import MADINAH from './sirah-madinah.json' with { type: 'json' }
import SIRAH from './sirah.json' with { type: 'json' }
import TAFSIR from './tafsir.json' with { type: 'json' }

// TAFSIR paling depan: bila satu kalimat juga ada di kamus lain, padanan di sana yang dipakai.
export default { ...TAFSIR, ...SERVER, ...SIRAH, ...MADINAH, ...PAHAMI, ...AYAT, ...ANTARMUKA }
