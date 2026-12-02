---
id: T-0986
title: Split rng, orbit, timeline tests and cover edges
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/rng.test.ts, src/core/orbit.test.ts, src/core/timeline.test.ts]
---
## Goal
Create three new test files (they don't exist yet) covering edges: rng stays in [0,1) and repeats per seed; orbit repeats each period; `firedBetween` boundaries and time running backwards.
## Acceptance
- [ ] Each new test fails under a one-line local mutation (record which, then restore).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Leave `src/core/timing-orbit-rng.test.ts` in place and unedited.
