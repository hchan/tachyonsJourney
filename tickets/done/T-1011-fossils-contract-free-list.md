---
id: T-1011
title: Contract test: move FossilLayersGame to the free-first-miss list
kind: test
chapter: none
parent: none
status: dropped
priority: low
size: S
model: sonnet
depends: [T-1003]
files: [src/game/minigames/freeFirstMiss.contract.test.ts]
---
## Goal
T-1003 gave Fossils a free first miss. Move FossilLayersGame from NO_FREE_FIRST_MISS to FREE_FIRST_MISS in freeFirstMiss.contract.test.ts. It needs a driver, not a one-line move: set the private `stack` to the fossils youngest-first (a wrong order) and call the private `judge()`; each call is one miss. Drop its stale NO_FREE_FIRST_MISS reason ("awaits owner text").
## Acceptance
- [ ] The contract test drives Fossils through free miss, counted miss, Retry and restart.
- [ ] `corepack pnpm gate` exits 0.

## Notes
Landed as T-1012.
