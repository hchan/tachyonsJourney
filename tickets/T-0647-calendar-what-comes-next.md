---
id: T-0647
title: Cosmic calendar - "What comes next?" card after Today (dark energy)
kind: content
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: normal
depends: [T-0646]
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts, src/game/ui/CosmicCalendarPanel.ts, src/game/ui/CosmicCalendarPanel.test.ts]
---

## Goal

After "Today", show one extra card that is not a date on the calendar: "Next year?" Space keeps growing, and dark energy (we do not know what it is) makes it grow faster and faster. If that keeps going, in the far future galaxies beyond our own neighbourhood drift out of sight. Tag `best-idea`; link `chapterId: 'ch11-war-within-the-universe'`.

- Data: a separate export `COSMIC_FUTURE` (same shape minus `yearsAgo`), not in `COSMIC_EVENTS`, so the date maths and ordering tests stay unchanged.
- Do not state a doubling time unless science-fact-checker confirms a number and wording; the owner's source said "every 20 billion years", which is not right as stated. Prefer no number.
- Panel: shown last at the year level only, visually marked "a best idea about the future".

Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): `COSMIC_FUTURE` has one entry, tag `best-idea`, body 35 words or fewer; the panel shows it after Today at the year level only.
- [ ] science-fact-checker runs on the text (main session).
- [ ] `corepack pnpm gate` exits 0.
