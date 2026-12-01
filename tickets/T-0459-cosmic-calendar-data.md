---
id: T-0459
title: Cosmic calendar data and date maths
kind: content
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: normal
depends: []
files: [src/core/cosmicCalendar.ts, src/core/cosmicCalendar.test.ts, src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---

## Goal

`toCalendar(yearsAgo)` returns `{month, day, hh, mm, ss}`, assuming 13.8 billion years in 365 days. About 14 events, each with id, years ago, title, a body of 30 words or fewer, a tag and an optional `chapterId`. Name the files `cosmicCalendar` (`src/core/timeline.ts` already exists).

Humans: include both "our species (Homo sapiens) at about 23:48 on 31 December" and "written history at about 23:59:49". Other anchors: Sun forms about 2 September, dinosaurs about 25 December, asteroid 30 December. science-fact-checker reviews these.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first
- [ ] 66 million years ago lands on 30 December; 300,000 years ago on 31 December around 23:48; 5,000 years ago within the last 11 seconds; every event has a tag; ids are unique
- [ ] `corepack pnpm gate` exits 0
- [ ] science-fact-checker and dialogue-tone-editor pass
