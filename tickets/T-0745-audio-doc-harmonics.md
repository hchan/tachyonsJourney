---
id: T-0745
title: AUDIO.md documents harmonics.ts
kind: docs
status: ready
chapter: none
priority: low
size: S
model: sonnet
depends: []
files: [docs/AUDIO.md, src/core/audio/audioDoc.test.ts]
---
## Goal
Describe `harmonicFreqs`, `harmonicLayers` and the 2000 Hz ceiling. Mark string-note cues (planned).
## Acceptance
- [ ] Test (fails first): the doc names both functions and the `HARMONIC_CEILING_HZ` value.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
If lint bans `node:fs` in `src/core`, put the test in `src/game/audio/` and report it.
