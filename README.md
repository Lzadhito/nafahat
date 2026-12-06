# Nafahat

A small web app (PWA) that supports a class of about 7 participants and one teacher (ustadz) who study Arabic to **understand the Qur'an word by word**. It is built for phones, in the browser, on iPhone and Android.

## The problem
Class members are working adults living far apart. The root problem is **consistency**: between the weekly nahwu/sharaf class (Tuesday 05:15 WIB) self-study is hard to keep up, and the ustadz cannot correct a recording from everyone every day. The goal is to read Arabic books and understand the Qur'an and lectures.

## The idea
A weekly rhythm that asks little of the ustadz:

1. **Tuesday class.** After class the ustadz picks the week's *pattern* (for example fi'il mudhari' or manshub), finds verses that show it and checks them (word meanings, vowelled text, morphology), and may pick the week's recitation verse.
2. **Daily quiz** (about five minutes). Five automatically checked questions on checked verses: word meanings and at least one question on the week's pattern. Finishing it is what counts as "studied today"; the score is private.
3. **Weekly recitation.** Once a week each participant records the reading of a verse shown **without vowel marks**. The ustadz corrects it by text or voice; correct vowelling shows correct i'rab. Saturday is the recommended day; sending later in the class week still works.
4. **Reminders** by Web Push at each person's own time (default 18:00 local): a daily one if the quiz is not done, and a Saturday one if the recitation is missing.

There is **no ranking**: the board only shows who has studied today, listed by name, with no scores, counts or streaks.

## Privacy
- A participant's recordings (akhwat or ikhwan) are readable only by that participant and the ustadz, enforced on the server, which is the only route to the data. Quiz results are readable only by their owner.
- The admin cannot listen to audio through the app.
- Access uses a secret personal link; there are no passwords.
- No textbook pages, text or audio, and no secrets, are ever committed.

## Data and license
Code and data are under **GPLv3** (`LICENSE`). The Qur'an text with per-word morphology comes from the [Quranic Arabic Corpus](https://corpus.quran.com) v0.4 (GPL, verbatim copy in `data/quran/sumber/`); Indonesian word meanings are prefilled from the GTAF word-by-word data via the QuranicWords dataset, and the ustadz checks and edits them. Attribution is shown in the app (Sumber screen) and in `data/quran/LICENSE`. Juz 29 and 30 are deliberately left out of the lessons.

## Specs
Behavior is specified with [OpenSpec](https://github.com/Fission-AI/OpenSpec) in `openspec/specs/`: `access-control`, `personal-links`, `time-zones`, `app-delivery`, `daily-practice`, `ustadz-review`, `admin`, `class-board`, `reminders`, `lesson-content`, plus `weekly-recitation` once the `quran-understanding` change is archived.

## Status
| Phase | Content | State |
|---|---|---|
| 0 | Record/playback test on real phones | Built, not yet tested on devices |
| 1 | Data model, visibility rules, links, time zones | Done on dummy data; backend (Cloudflare Worker + D1) planned, not yet built |
| 2 | Daily quiz (Today screen) | Done (dummy) |
| 3 | Ustadz screens (verse check, pattern, search, weekly queue) and admin screens (people, class schedule) | Done (dummy) |
| 4 | Board: studied today, by name | Done |
| 5 | Web Push reminders (daily and weekly) | Done (dummy); device test pending |
| 6 | Two-week trial | Not done; needs real use |
| 7 | Weekly recitation and correction | Done (dummy) |

## Run
```
npm install
npm run dev     # http://localhost:5173/
npm test
npm run build
npm run quran:data   # regenerate per-surah data and the pattern index
```
Stack: Vite + React (client-rendered), Tailwind + daisyUI, hosted on Cloudflare; a Worker with a D1 database is planned for data (see `openspec/changes/worker-d1-backend/`). Technical decisions are open for discussion.

## Open questions
- Audio format across iPhone and Android (decided by the real-phone test).
- How many checked verses are needed before the first quiz is ready (depends on verse length).

## Decisions
- License: GPLv3.
- Push reminders: scheduled by a Worker cron every 5 minutes (free tier).
- Recordings are deleted after 30 days.
- The installed iPhone app asks for the personal link once on first open.
- The personal-link token is sent with every request; the server looks the person up by the token's hash and never trusts an identity sent by the client.

## Deferred
AI conversation partner, vocabulary module, weekly recap, listening-to-lectures exercises, syntax (fa'il, khabar) questions.

## Glossary
- **Pekan**: a class week, from one nahwu class to the next. **Pola**: the week's grammar pattern. **Kuis**: the daily quiz. **Rekaman**: the weekly recitation.
- **Ikhwan / akhwat**: male / female participants. **Ustadz**: the teacher.
- **Nahwu / sharaf**: Arabic syntax / morphology. **Marfu', manshub, majrur**: nominative, accusative, genitive. **Fi'il madhi / mudhari' / amr**: past, present, imperative verb.
