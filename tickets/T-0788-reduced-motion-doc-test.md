---
id: T-0788
title: REDUCED-MOTION.md table checked against code by a test
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0785, T-0786, T-0787]
files: [docs/REDUCED-MOTION.md, src/game/reducedMotionDoc.test.ts]
---
## Goal
The table is missing StarKitchenGame and Hydrogen. Add a test that scans `src/game/**/*.ts` (not tests) for `onReducedMotionChange`, `onReducedMotionChanged` or `changedata-reducedMotion` and checks that the doc names each class. Add the missing rows, plus rows for T-0785 to T-0787.
## Acceptance
- [ ] The test fails on today's doc (Kitchen and Hydrogen are missing) and passes after the rows are added.
- [ ] The test lives under src/ so Vitest collects it. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Describe only code that exists on master when this ticket is built.
