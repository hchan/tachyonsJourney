---
id: T-0781
title: Registry test pins Boot first and fixes the stale "six mini-games" comment
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/registry.ts, src/game/scenes/registry.test.ts]
---
## Goal
Phaser auto-starts the first scene in the array. `keys.test.ts` checks registration but not the order. The comment in `registry.ts` says "six"; there are 13 lazy loaders.
## Acceptance
- [ ] New test: entry 0 is Boot, entry 1 is Preload, and no lazy-loaded game class is in `PHASE1_SCENES`.
- [ ] The comment no longer gives a count.
