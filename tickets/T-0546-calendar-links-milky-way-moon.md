---
id: T-0546
title: Link the Milky Way and Moon calendar events to chapters
kind: content
status: ready
chapter: all
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts]
---
## Goal
Link `milky-way` to `ch04-escape-into-the-vacuum` and `moon-forms` to `ch07-a-planet-called-earth`, but only if that chapter's text mentions the topic. Otherwise leave the event unlinked and say so.
## Acceptance
- [ ] Fails first: tests check both links and check that each linked chapter's facts mention "galax" or "Moon".
- [ ] Run `science-fact-checker`.
- [ ] `corepack pnpm gate` exits 0.
