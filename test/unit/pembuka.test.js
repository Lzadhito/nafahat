import { expect, it } from 'vitest'
import HTML from '../../index.html?raw'

// Al-Mu'jam al-Kabir 720 (https://app.turath.io/book/1733?page=841).
const SUMBER = 'افْعَلُوا الْخَيْرَ دَهْرَكُمْ، وَتَعَرَّضُوا لِنَفَحَاتِ رَحْمَةِ اللهِ، فَإِنَّ لِلَّهِ نَفَحَاتٍ مِنْ رَحْمَتِهِ يُصِيبُ بِهَا مَنْ يَشَاءُ مِنْ عِبَادِهِ، وَسَلُوا اللهَ أَنْ يَسْتُرَ عَوْرَاتِكُمْ، وَأَنْ يُؤَمِّنَ رَوْعَاتِكُمْ'

it('hadis di layar pembuka persis seperti sumbernya', () => {
  const arab = HTML.match(/<p class="pembuka-arab[^>]*>(.*?)<\/p>/)[1].replace(/<[^>]+>|[«»…]/g, '').trim()
  expect(arab.length).toBeGreaterThan(80)
  expect(SUMBER).toContain(arab)
})
