# Design

## Context

Patterns live in one place, `POLA` in `src/lib/tata-bahasa.js`. Each is a `(feature, value)` pair on a word's morphology (`kata.morf[fitur] === nilai`), with an optional `jenis` restriction. The same list drives the dropdown (`PekanUstadz.jsx`), the pre-built verse index (`scripts/quran-indeks.js` → `data/quran/pola/<fitur>-<nilai>.json`), verse search, and the quiz pattern question (`src/lib/kuis.js`), whose options are all values of the feature, cut to four. The data already stores `morf.mood` (IND, SUBJ, JUS; only on present-tense verbs) and `morf.jenis` (34 part-of-speech tags with class terms in `ISTILAH.jenis`), so no data re-import is needed. See proposal.md for scope.

## Goals / Non-Goals

**Goals:**
- Add mood and word-kind patterns with the least new machinery: they are plain `(feature, value)` pairs, so matching, indexing, search and highlighting work unchanged.
- Keep quiz questions fair: a word-kind question never mixes isim and huruf options.

**Non-Goals:**
- Editing the list from the app, per-ustadz hiding of patterns, or combined patterns.
- The broad groups isim / fi'il / harf as a pattern. They are derived from `jenis`, not stored, and would need new matching and indexing. Left for later if asked.

## Decisions

1. **New patterns are added to `POLA` as more `pola(...)` calls.** Mood: `pola('mood', ['IND','SUBJ','JUS'], 'V')`, named "fi'il mudhari' marfu'/manshub/majzum" so they are not confused with noun case. Word kinds: `pola('jenis', [...])` with no extra restriction. Ids become `mood:JUS`, `jenis:P`, … (no clash with `kasus:ACC`). Alternative: a separate list for the new kinds; rejected, because the index script, tests and dropdown would each need to read two lists.

2. **Word kinds included** (word counts from the data): isim: PRON dhamir 3,301; REL isim maushul 3,549; DEM isim isyarah 1,059; ADJ sifat 1,961; PN isim alam 3,911; T zharf zaman 1,166; LOC zharf makan 669. Huruf: P huruf jar 7,446; NEG nafi 2,643; ACC nashab 2,283; COND syarat 1,048; CONJ 'athaf 756; SUB mashdar 681; RES hashr 558; INTG istifham 436; CERT tahqiq 414; PRO nahi 327. Left out: the generic noun `N` (too broad to teach), `V` (every verb), and tags under ~100 words (IMPN, PREV, SUP, INL, AVR, SUR, EXH, ANS, FUT, INT, AMD, EXL, INC, RET, EXP). The owner can trim or extend this list; it is one array.

3. **A `grup` label on each pattern replaces the `GRUP` map in `PekanUstadz.jsx`.** Today the group comes from the feature, but `jenis` patterns split into two groups (isim, huruf), so the pattern itself carries it: "I'rab isim", "Waktu fi'il", "I'rab fi'il mudhari'", "Bentuk fi'il", "Jumlah", "Jenis kata", "Jenis isim", "Huruf". The dropdown is already searchable (`Pilih`), so ~40 entries are manageable on a phone.

4. **Quiz options for `jenis` come from the same group.** `soalPola` takes the options from the feature's values; for `jenis` it takes only the values of patterns in the same `grup`, then cuts to four with the right answer kept, as it does today. Mood has three values and needs no cutting. Question texts are added per feature: mood "Fi'il mudhari' yang disorot dalam keadaan apa?", jenis "Kata yang disorot termasuk jenis apa?". Alternative: all 34 `jenis` values as distractors; rejected, because "isim" vs "sifat" or two obscure huruf names make the question unfair.

5. **Index files are generated, not hand-written.** `npm run quran:data` writes the 20 new files (~0.5 MB raw); the existing index test already compares files with a recount, so it covers them.

## Risks / Trade-offs

- [The quiz's random fallback (no pattern this or last week) picks from every pattern, so obscure huruf may now appear] → Accepted for simplicity; see Open Questions.
- [A word-kind pattern such as huruf jar matches thousands of verses (3,861), and the picker has more entries] → Verse search is already paged (20 per page) with a surah filter.
- [A word's `jenis` tag is the corpus's, and class terms may differ slightly (e.g. QAC "P" is huruf jar, "ACC" is huruf nashab)] → Terms are defined once in `ISTILAH.jenis`; the ustadz sees the same terms on the verse-check screen. Dubious terms are corrected there.

## Migration Plan

No data migration. Saved patterns keep their ids. Run `npm run quran:data` to add the index files and commit them with the code. Rollback: remove the new entries and index files; a week already set to a removed pattern would be refused by validation, so remove only before it is used.

## Open Questions

- Should the quiz's random fallback exclude word-kind patterns? Today any pattern with a matching word can be picked when the ustadz set none. Easy to restrict later with one filter.
- Should the ustadz also get the broad "isim / fi'il / harf" pattern? It needs derived matching.
