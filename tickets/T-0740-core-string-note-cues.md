---
id: T-0740
title: Pure string-note cue recipes built from harmonicLayers
kind: feature
status: ready
chapter: ch12
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/audio/stringNotes.ts, src/core/audio/stringNotes.test.ts]
---
## Goal
Using `harmonics.ts`, export `stringNoteId(i)` (`'string-note-<i>'`), `isStringNoteId`, and `stringNoteCue(i)`: rising pentatonic base, `harmonicLayers(base, 4)`, fewer harmonics in `reducedLayers`, caption "Soft string note" (draft for owner). Shape it like `bigbangCue.ts`.
## Acceptance
- [ ] Tests (fail first): ids round-trip; bases rise with i; every freq <= `HARMONIC_CEILING_HZ`; summed gain no louder than the `success` cue; reduced has fewer layers.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Pure: no DOM or AudioContext. Do not widen `CueId` in `recipes.ts`.
