# Kelas Arab App

A small web app (PWA) that supports a daily Arabic class of about 7 participants and one teacher (ustadz). It is built for phones, in the browser, on iPhone and Android.

## The problem
Class members are working adults living far apart, with almost no chance to speak Arabic with anyone. The root problem is **consistency**, not ability: they can already hold simple conversations, but performance drops because self-study is hard to keep up. The class goal is to **read Arabic books (kitab) and understand lectures**; speaking is practice, not the end goal.

## The idea
Five minutes a day, one block, at a time that suits each person.

1. **Listen** to a short model audio of today's slice of a dialogue (hiwar).
2. **Practice** reading along while the text gradually fades.
3. **Submit** a recording of your role without looking at the text.
4. **Play the joint conversation** with your weekly partner's recording.
5. The ustadz gives short corrections.

Two stages: **stage 1** uses prepared dialogues from a textbook to build patterns; **stage 2 (ta'bir)** has participants compose their own dialogue around a theme.

## Privacy
- An akhwat participant's recordings are readable only by her and the ustadz, enforced at the database level.
- The admin cannot listen to audio through the app.
- Access uses a secret personal link; there are no passwords.
- No textbook pages, text or audio, and no secrets, are ever committed.

## Specs
Behavior is specified with [OpenSpec](https://github.com/Fission-AI/OpenSpec) in `openspec/specs/`: `access-control`, `personal-links`, `time-zones`, `app-delivery`, `daily-practice`, `tabir`, `ustadz-review`, `admin`, `class-board`, `reminders`, `lesson-content`.

## Status
| Phase | Content | State |
|---|---|---|
| 0 | Record/playback test on real phones | Built, not yet tested on devices |
| 1 | Data model, visibility rules, links, time zones | Done on dummy data; Supabase not yet connected |
| 2 | Today screen (stage 1) | Done (dummy) |
| 3 | Ustadz and admin screens | Done (dummy) |
| 4 | Board and streak rules | Done |
| 5 | Web Push reminders | Done (dummy); device test pending |
| 6 | Two-week trial | Simulated only |
| 7 | Stage 2 (ta'bir) | Done (dummy) |

## Run
```
npm install
npm run dev     # http://localhost:5173/
npm test
npm run build
```
Stack: Vite + React (client-rendered), Tailwind + daisyUI, static hosting on Cloudflare, Supabase planned for data. Technical decisions are open for discussion.

## Open questions
- Audio format across iPhone and Android (decided by the real-phone test).

## Decisions
- License: MIT.
- Push reminders: scheduled by GitHub Actions every 5 minutes (free while the repo is public).
- Recordings are deleted after 30 days.
- The installed iPhone app asks for the personal link once on first open.
- A personal link maps to an anonymous Supabase session; the server maps the token to the person.

## Deferred
AI conversation partner, vocabulary module, weekly recap, automatic pair rotation, listening-to-lectures exercises.

## Glossary
- **Hiwar**: a dialogue. **Ta'bir**: free expression (stage 2). **Setoran**: a submitted recording.
- **Ikhwan / akhwat**: male / female participants. **Ustadz**: the teacher.
- **Nahwu / sharaf**: Arabic syntax / morphology. **Mufradat**: vocabulary.
