# Design

## Context

See proposal.md. Navigation is plain client state in `Layar` (`src/App.jsx`): a current page key, no router. The menu per role comes from one function; page components stay as they are and receive a `buka(page)` function through the existing app context.

## Goals / Non-Goals

- Goal: a menu that reflects roles and a first page that is each role's daily task.
- Non-goal: a router or browser back-button history. Pages are few and switching is instant.
- Non-goal: changing the repo, data, or access rules.

## Decisions

- **Opening page = first menu entry.** Order is Koreksi, Latihan, Kelas, Atur, so the ustadz opens on Koreksi and a participant on Latihan. One rule, no per-role special case. Alternative: a separate "home" page for the ustadz; rejected because Koreksi already is the task list.
- **Create form as a menu-less page (`pekan`).** Read and create are different jobs; keeping the form on Koreksi buried the queue under three long steps. It is opened by a button and keeps `Koreksi` highlighted so the person knows where they are. Alternative: a fourth menu item; rejected because it is used about once a week.
- **Badge counts only uncorrected submissions**, reloaded on every page change, so a new submission is counted without a manual refresh. It reuses the same `antreanUstadz` read as the Koreksi page.
- **Compact rows over cards-in-a-card.** Note box opens on demand; corrected rows load their note only when opened, using the existing `daftarKoreksi` read.
- **`?tab=pekan` and `?tab=sumber` allowed outside the menu**, `pekan` for the ustadz only; any other page not in the person's menu falls back to the first one.

## Risks / Trade-offs

- [The badge costs one extra read per page change] → Local repo is in memory now; revisit with the Worker backend (`worker-d1-backend`) by counting on the server.
- [Admin who is also a participant opens on Latihan, not Atur] → Intended: Atur is one tap away; an admin without other roles still opens on Kelas, the first menu item.
