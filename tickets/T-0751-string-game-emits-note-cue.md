---
id: T-0751
title: StringGame emits string-note cues
kind: feature
status: draft
chapter: ch12
priority: normal
size: S
model: sonnet
depends: [T-0739, T-0741]
files: []
---
## Goal
Have StringGame emit `SOUND_CUE_EVENT` with `stringNoteId(i)` when a string is plucked. cueRouter (T-0741) already plays it. Fill in `files:` when dispatching.
## Acceptance
- [ ] Test (fails first): plucking string i emits `string-note-i`.
- [ ] `corepack pnpm gate` exits 0.
