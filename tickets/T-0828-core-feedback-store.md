---
id: T-0828
title: Core feedback store - three-face rating and "this was confusing" notes, local only
kind: feature
status: ready
chapter: none
parent: T-0045
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/feedback.ts, src/core/feedback.test.ts]
---
## Goal
Pure module: `recordRating(store, chapterId, 1|2|3)` and `recordConfusing(store, chapterId, stepIndex)`. The store comes in as a parameter, like safeStorage. `exportCode(store)` returns a short letters-and-digits code an adult can copy by hand. No network.
## Acceptance
- [ ] Tests fail first: a round trip, a size cap (oldest entries dropped), a broken store does not throw, and the code is under 40 characters for 12 chapters.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No phaser or DOM imports. Do not touch src/core/save* or settings*. No personal data.
