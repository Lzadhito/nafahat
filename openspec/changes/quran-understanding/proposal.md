# Proposal

## Why

The class goal is to read Arabic books and understand the Qur'an word by word, but the app trains memorised dialogue (hiwar) and asks the ustadz to correct up to 49 recordings a week, while he can review only 2–3 a day. The real class meets on Tuesday (nahwu/sharaf) and Thursday (hiwar) at 05:15, and the hiwar session needs no preparation in the app. The app should instead reinforce understanding of real text between classes, with little load on the ustadz.

## What Changes

- **BREAKING**: the daily dialogue practice (listen, fading text, record own role, daily corrections) is replaced by a **daily quiz** provided by the app: five automatically checked questions on a Qur'an verse, asking word meanings and one question on the week's nahwu/sharaf pattern. No recording and no ustadz work per day.
- **New weekly task**: once a week each participant records the reading of a verse shown **without vowel marks**; the ustadz corrects it (correct vowel marks show correct i'rab). Seven recordings a week, within the ustadz's capacity. The week follows the Tuesday class; completion is *recommended* by Saturday and later submissions are still accepted.
- **Weekly pattern**: after the Tuesday class the ustadz picks the week's pattern from a fixed list of patterns present in the morphology data (for example case: marfu'/manshub/majrur, past/present verb, verb form I–X, number). The app suggests verses containing it; the ustadz may pick verses. If he picks nothing, the quiz falls back to the previous week's pattern, then to checked verses in order.
- **Content source**: the Qur'an with per-word morphology for every verse (Quranic Arabic Corpus) and Indonesian word meanings prefilled from GTAF word-by-word data. Meanings are a default only: the ustadz checks and edits them, and only checked verses enter quizzes and tasks. Sources are attributed in the app with a link to corpus.quran.com. Full verse translations (for example Kemenag) are not used.
- **Board**: shows only whether each person has studied today (finished today's quiz). **BREAKING**: streaks, scores and any ranking are removed; the app has no competitive element.
- **Reminders**: each participant chooses their own reminder time, default 18:00 local time. A weekly reminder is sent on the recommended day if the recording is not yet sent.
- **Class schedule**: the admin sets the nahwu class day and time (default Tuesday 05:15 Asia/Jakarta); everyone sees it in their own zone.
- **BREAKING**: hiwar, the ABY hiwar library, model audio, daily roles, slice size and ta'bir (stage 2) are removed from the app and its code.
- **License**: the repository is relicensed from MIT to GPLv3 (the owner is the sole author), so the GPL Qur'an data can be committed with the code. The ABY ban on textbook material in git stays.

## Capabilities

### New Capabilities
- `weekly-recitation`: the weekly recording of an unvowelled verse, its week and recommended completion day, and its correction by the ustadz.

### Modified Capabilities
- `daily-practice`: dialogue session, roles, recording and next-day corrections are replaced by the daily five-question quiz and what counts as studied today.
- `lesson-content`: dialogue data, role labels, slice size and model audio are removed; content becomes Qur'an verses with per-word morphology, editable prefilled meanings, a checked status and source attribution.
- `ustadz-review`: daily queue, model audio and slice/theme scheduling are replaced by weekly pattern selection, verse search, verse checking and a weekly correction queue.
- `class-board`: streaks are removed; the board shows only "studied today" with no ranking.
- `access-control`: the board rule no longer mentions streaks; quiz results are private to their owner.
- `admin`: dialogue entry and slice size are removed; the admin sets the class schedule.
- `reminders`: participant-chosen time with an 18:00 default, plus the weekly recording reminder.
- `time-zones`: daily slices become the daily quiz; the class time is one instant shown in each zone.
- `tabir`: all requirements removed.

## Impact

- Removed code: hiwar and ta'bir screens and logic (`src/layar/Latihan.jsx` stage 1 parts, `Tabir.jsx`, `PratinjauHiwar.jsx`, scheduling in `Koreksi.jsx`, `src/lib/jadwal.js`, slice settings in `Atur.jsx`), the ABY auto-load in `src/repo.js`, and their tests.
- New: Qur'an data import (morphology and GTAF meanings) under a data folder with attribution, quiz generation, pattern-to-verse search, verse checking screen, weekly recitation flow.
- In-flight changes: `aby-hiwar-library` is abandoned and should not be archived. `worker-d1-backend` stays valid but its "load the ABY library into D1" item is replaced by loading Qur'an data. `seed-produksi` must drop the ABY item and use 18:00 instead of 05:00 as the reminder default.
- Docs: `LICENSE`, `README.md`, `STATUS.md`, `CLAUDE.md` (product description, phases, glossary).
- Storage: Qur'an text, morphology and meanings add a few MB to the database; weekly audio drops from about 49 to 7 recordings a week.

## Open Questions (product decisions, not decided here)

1. Should the ustadz see participants' quiz results? This proposal keeps them visible to their owner only.
2. Can a participant redo today's quiz after finishing it? This proposal allows practice retries, but the day already counts after the first completion.
3. Which verse is the weekly recitation text when the ustadz picks none? This proposal uses the first of the week's quiz verses.
4. Is the recording limit still about 90 seconds, or longer for long verses?
5. What happens to the `daily-practice` and `tabir` spec files at archive: the Purpose of `daily-practice` needs rewriting, and `tabir` should be deleted.
