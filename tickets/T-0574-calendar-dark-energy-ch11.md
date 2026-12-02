---
id: T-0574
title: Cosmic calendar event for ch11 - dark energy takes over
kind: content
status: ready
chapter: ch11
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---
## Goal
Add the event "Space starts speeding up", `yearsAgo` about 5e9, tag `best-idea`, `chapterId: 'ch11-war-within-the-universe'`. Put it in the right place in the list.
## Acceptance
- [ ] A test checks that ch11 has a calendar event and that the list stays in time order.
- [ ] `science-fact-checker` has been run.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
