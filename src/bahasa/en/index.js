import ANTARMUKA from './antarmuka.json' with { type: 'json' }
import AYAT from './ayat.json' with { type: 'json' }
import PAHAMI from './pahami.json' with { type: 'json' }
import SERVER from './server.json' with { type: 'json' }
import MADINAH from './sirah-madinah.json' with { type: 'json' }
import SIRAH from './sirah.json' with { type: 'json' }

export default { ...SERVER, ...SIRAH, ...MADINAH, ...PAHAMI, ...AYAT, ...ANTARMUKA }
