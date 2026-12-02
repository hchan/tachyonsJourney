---
id: T-0750
title: Widen PlayableCue to include StringNoteRecipe
kind: cleanup
status: ready
chapter: ch12
priority: low
size: S
model: sonnet
depends: [T-0741]
files: [src/game/audio/SynthHost.ts, src/game/audio/cueRouter.ts, src/game/audio/cueRouter.test.ts]
---
## Goal
Add `StringNoteRecipe` to `PlayableCue` in SynthHost.ts and remove the cast in cueRouter.ts (T-0741 added it because SynthHost.ts was outside that ticket's files). Check caption listeners cope with the string-note id.
## Acceptance
- [ ] No `as unknown as` cast left in cueRouter.ts.
- [ ] `corepack pnpm gate` exits 0.
