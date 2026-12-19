import { describe, expect, it } from 'vitest'
import { ambilSurah, QF_OAUTH, QURANENC } from '../../worker/sumberQuran.js'

// Respons tiruan berbentuk API asli; isinya huruf polos dan arti buatan, bukan teks Al-Qur'an.
function palsu() {
  const panggilan = []
  const f = async (url, init = {}) => {
    panggilan.push({ url, init })
    if (url === QF_OAUTH) return Response.json({ access_token: 'tok', expires_in: 3600 })
    if (url.startsWith(`${QURANENC}/`)) return Response.json({ result: [{ aya: '1', translation: 'terjemah satu' }, { aya: '2', translation: 'terjemah dua' }] })
    const hal = Number(new URL(url).searchParams.get('page'))
    const ayat = hal === 1 ? 1 : 2
    return Response.json({ pagination: { total_pages: 2 }, verses: [{ verse_number: ayat, words: [
      { position: 1, char_type_name: 'word', text_uthmani: 'ابت', translation: { text: `arti ${ayat}`, language_name: 'indonesian' } },
      { position: 2, char_type_name: 'end', text_uthmani: '١', translation: { text: '(1)' } },
    ] }] })
  }
  return { f, panggilan }
}

describe('Sumber Quran', () => {
  it('tanpa kunci: galat jelas', async () => {
    await expect(ambilSurah({}, 1, palsu().f)).rejects.toThrow(/kunci Quran Foundation/i)
  })
  it('menggabungkan kata QF (semua halaman) dan terjemahan Kemenag; tanda akhir ayat dibuang', async () => {
    const { f, panggilan } = palsu()
    const d = await ambilSurah({ QF_CLIENT_ID: 'id', QF_CLIENT_SECRET: 'rahasia' }, 1, f)
    expect(d.ayat).toEqual([
      { a: 1, terjemah: 'terjemah satu', kata: [{ p: 1, ar: 'ابت', arti: 'arti 1' }] },
      { a: 2, terjemah: 'terjemah dua', kata: [{ p: 1, ar: 'ابت', arti: 'arti 2' }] },
    ])
    expect(d.sumber.bahasa_arti).toEqual(['indonesian'])
    const qf = panggilan.filter((p) => p.url.includes('/verses/by_chapter/1'))
    expect(qf).toHaveLength(2)
    expect(qf[0].url).toContain('language=id')
    expect(qf[0].init.headers).toMatchObject({ 'x-auth-token': 'tok', 'x-client-id': 'id' })
    expect(panggilan.find((p) => p.url === QF_OAUTH).init.headers.authorization).toBe(`Basic ${btoa('id:rahasia')}`)
  })
})
