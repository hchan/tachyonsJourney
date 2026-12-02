---
id: T-0763
title: RedshiftGame joins the a11y, reduced-motion and text-scale contract tests
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/minigames/a11y.contract.test.ts, src/game/minigames/reducedMotion.contract.test.ts, src/game/minigames/textScale.test.ts, src/game/minigames/redshift/RedshiftGame.ts]
---
## Goal
These three suites use fixed game lists; RedshiftGame (not wired in yet) is on none of them.
## Acceptance
- [ ] Each suite has a redshift case; fix any failure it exposes in RedshiftGame.ts.
- [ ] The a11y header comment's count matches the list.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Don't touch `src/core/redshift.ts` (T-0749) or wire redshift into chapters. No player-facing string changes.
