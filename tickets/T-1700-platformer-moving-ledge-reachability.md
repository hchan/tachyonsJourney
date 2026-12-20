---
id: T-1700
title: Platformer levels - check moving ledges are reachable long enough, not just at their best moment
kind: code
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/core/platformerLevels.ts, src/core/platformerLevels.test.ts]
---
## Goal
`leap()` (`src/core/platformerLevels.ts:98-99`) is documented as the "worst-case gap and rise", but with `extent()` (line 92) it measures the union of each platform's whole motion, which is the best case. A level can pass while a moving ledge is only in reach for an instant.

Add a pure check: sample both platforms with `platformAt` (or the existing position function) over one full motion period at 60 steps per second, and count the time the leap is within the jump limits. Require at least 1 s of reachable time per period for every consecutive pair. Fix the `leap()` doc comment to say what it really measures.

Run the check over the shipped levels. If a shipped level fails, do not retune it here: mark that case `it.todo` with the level id and report a follow-up ticket `T-new-platformer-retune` in your report.

## Acceptance
- [ ] Fails first: a synthetic level whose moving ledge is in reach for under 1 s fails the new check; a static level passes.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Pure core code only; no Phaser. Motion stays time-based.
