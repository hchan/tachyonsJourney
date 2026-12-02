---
id: T-0751
title: StringGame plays a string note when each bead is reached
kind: feature
status: ready
chapter: ch12
priority: normal
size: S
model: sonnet
depends: [T-0739, T-0741]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Decision (2026-12-01, delegated by owner): ch12 string notes play only when a bead is reached. In the reach loop of `StringGame.ts` (around line 84-88, where each bead is marked reached), emit `SOUND_CUE_EVENT` with `stringNoteId(reachedCount)` through `this.game.events`, once per bead. Nothing on input or elsewhere in `update`; a retry (`resetAttempt`) restarts at note 0. cueRouter already plays `string-note-N`. The ch12 pad chord and button clicks stay as they are.
## Acceptance
- [ ] Tests (fail first): reaching bead i emits `string-note-i` exactly once; steering with no bead reached emits nothing; after `resetAttempt` the next note is `string-note-0`.
- [ ] `corepack pnpm gate` exits 0. (Main session runs three-disposal-reviewer.)
## Notes / DO NOT
Do not edit beads.test.ts (T-0815 is editing it), pads.ts, padRouter.ts or Director.ts. Use the existing emitter; add no new listeners.
