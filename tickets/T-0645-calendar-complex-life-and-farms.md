---
id: T-0645
title: Cosmic calendar - add "complex life" and "first farms" events
kind: content
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: high
depends: []
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts, src/game/ui/CosmicCalendarPanel.test.ts]
---

## Goal

Inspiration: the owner's notes on the "Cosmic Calendar" video by Stargaze (themes only; no text, images or audio from it). Two gaps in `COSMIC_EVENTS`:

1. `complex-life`, about 575 million years ago (between `oxygen` and `animals`): the first large living things made of many cells show up in the fossil record. Tag `established`. Body 35 words or fewer, reading age 9-13, numbers rounded with "about".
2. `first-farms`, about 12,000 years ago (between `homo-sapiens` and `written-history`): people began to farm and build towns, the start of civilisation. Say where it falls on 31 December (compute with `toCalendar`, do not guess). Tag `established`.

Keep the array oldest first. `CosmicCalendarPanel.test.ts` pins the number of 31 December events (`3 + 2` buttons); update only that count.

Do not use "15 billion years" or "civilisation tens of thousands of years ago" (both wrong). Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): both ids exist, in age order, bodies 35 words or fewer, and any date stated in the body matches `toCalendar`.
- [ ] science-fact-checker and dialogue-tone-editor run on the two bodies (main session).
- [ ] `corepack pnpm gate` exits 0.
