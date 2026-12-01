---
id: T-0142
title: Cap the 3D canvas at 30 fps and stop rendering while a DOM panel covers the game
kind: feature
status: review
chapter: none
parent: T-0094
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts]
---
## Goal
Save battery and heat on school laptops and tablets. In `ThreeHost`'s step: accumulate elapsed time and render the three canvas at most every 1000/30 ms (do not use Phaser's global fps limit, which would slow the whole game). Add `setOccluded(reason: string, on: boolean)` on the host: while any reason is set the host does not render (the last frame stays on screen). Time-based motion must stay correct (use elapsed time, never per-frame increments). The shell can call `setOccluded` later (separate ticket); only the host and its test change here. Read `.claude/rules/three-render.md`.

## Acceptance
- [ ] Test with the fake renderer: 60 steps at 16.7 ms give at most 30 renders; an occluded host renders zero; clearing every reason resumes; two reasons need both cleared.
- [ ] `renderer.info.memory` tests still pass. `corepack pnpm gate` exit 0.

## Notes / DO NOT
- Only `ThreeHost` owns the renderer. No new rAF loop.
