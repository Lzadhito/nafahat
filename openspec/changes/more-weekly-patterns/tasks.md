# Tasks

## 1. Pattern list

- [x] 1.1 In `src/lib/tata-bahasa.js`, add the three mood patterns and the 17 word-kind patterns (design decisions 1 and 2), give every pattern a `grup` label (decision 3), and run `npm run quran:data`. Verify with the existing pattern tests (ids unique, every pattern has a matching word) extended with: mood patterns match only present-tense verbs, `jenis:P` matches a known preposition word, and the new `data/quran/pola/*.json` files exist and `npm test` index test passes.

## 2. Ustadz screen

- [x] 2.1 In `src/layar/PekanUstadz.jsx`, build the dropdown groups from each pattern's `grup` instead of the `GRUP` feature map. Verify at 390px in the browser: the new groups are listed, searching "jar" and "majzum" finds them, picking "fi'il mudhari' majzum" lists verses with the word highlighted, and a week saved earlier with "isim manshub" still shows.

## 3. Quiz

- [x] 3.1 In `src/lib/kuis.js`, add question texts for mood and jenis and restrict `jenis` options to the same group (design decision 4). Verify with tests in `src/lib/kuis.test.js`: a mood question has three options with the right one present; a "huruf nafi" question has only huruf options, includes the right answer and has at most four options; an isim-kind question has no huruf option.
- [x] 3.2 Run the whole suite and build. Verify `npm test` and `npm run build` are clean, and that the build output has no ABY text, PDF or audio.
