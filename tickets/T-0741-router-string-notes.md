---
id: T-0741
title: cueRouter plays string-note cues
kind: feature
status: ready
chapter: ch12
priority: normal
size: S
model: sonnet
depends: [T-0740]
files: [src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts]
---
## Goal
In `onCue`, route `isStringNoteId(id)` to `synth.cue(stringNoteCue(...), { reduced })`, like the Big Bang branch.
## Acceptance
- [ ] Test (fails first): emitting `SOUND_CUE_EVENT` with `'string-note-2'` calls the synth once; an unknown `'string-note-x'` is ignored.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
StringGame emitting the cue is a follow-up after T-0739 (file it as `T-new`).
