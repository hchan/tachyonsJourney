---
id: T-0711
title: Pure redshift rules for a Redshift Ruler prototype
kind: feature
status: ready
chapter: ch10
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/redshift.ts, src/core/redshift.test.ts]
---
## Goal
This splits the story-free part out of T-0087.
- `shiftNm(restNm, z)` returns the observed wavelength.
- `makeRound(seed, count)` makes 3 or 4 galaxies, each with a distance, a `z` and a hydrogen line. The rest wavelengths are imported from `LINE_REFERENCES` in `spectralLines.ts`.
- `judgeOrder(order)` checks that the galaxies are sorted nearest to furthest, with a tolerance.
- `hintFor(...)` returns a hint.

Rules:
- Further away means a bigger shift (Hubble).
- Every shifted line stays between 380 and 700 nm.
- Each galaxy also gets a position marker, so colour is never the only cue.
- No `phaser`, `three` or DOM imports. Do not edit `src/core/index.ts`.
## Acceptance
- [ ] Tests fail first, then pass. They cover: the shift is monotonic with distance, lines stay in the visible range, the same seed gives the same round, and the judge rejects a swapped pair.
- [ ] `corepack pnpm gate` exits 0.
