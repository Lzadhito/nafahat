# Proposal

## Why

The ustadz picks the week's pattern from a fixed list of 21 patterns: noun case, verb tense, verb form I–X, number and gender. Topics the class actually covers are missing, such as the verb moods (marfu'/manshub/majzum) and the kinds of particles and nouns (huruf jar, huruf nafi, dhamir, isim maushul). The morphology data already identifies these words, but the ustadz cannot select them, so the pattern, verse search and quiz cannot follow the lesson.

## What Changes

- Add three **verb mood** patterns: fi'il mudhari' marfu', manshub and majzum (data feature `mood`, ~8,300 words).
- Add **word kind** patterns from the data's part-of-speech tag: 7 kinds of isim (dhamir, isim maushul, isim isyarah, sifat, isim alam, zharf zaman, zharf makan) and 10 kinds of huruf (huruf jar, nafi, nashab, syarat, 'athaf, mashdar, hashr, istifham, tahqiq, nahi). The exact subset is listed in design.md and can be trimmed.
- The pattern dropdown groups the new patterns ("I'rab fi'il mudhari'", "Jenis isim", "Huruf") next to the existing groups.
- Verse search highlights words of the new patterns, and the daily quiz asks about them like any other pattern. A word-kind question offers only kinds of the same group as options, so a huruf question never offers an isim.
- Not changed: the ustadz still cannot add, remove or combine patterns from the app. The list stays fixed in code (Option A from the discussion). Combined patterns (for example "fi'il mudhari' majzum jamak") and an in-app list editor are out of scope.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `ustadz-review`: the list of patterns the ustadz can pick from also covers verb mood and word kind.
- `daily-practice`: the quiz's pattern question also works for verb mood and word kind, with options from the same group.

## Impact

- Code: `src/lib/tata-bahasa.js` (pattern list and group labels), `src/lib/kuis.js` (question text and option choice for word-kind patterns), `src/layar/PekanUstadz.jsx` (groups), `scripts/quran-indeks.js` unchanged but run again.
- Data: `data/quran/pola/` gains 20 index files, about 0.5 MB raw, loaded one at a time on demand like the existing ones.
- Tests: the pattern-list tests (every pattern has a matching word, ids unique), the index test, and quiz tests.
- No change to the database, access rules or the stored pattern value (`fitur:nilai` ids). Existing saved patterns keep working.
- Depends on the unarchived `quran-understanding` change (weekly pattern, verse search, quiz); archive that change first so the new requirements land next to the ones they extend.
