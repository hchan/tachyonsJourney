---
id: T-0818
title: RedshiftGame reads its intro and win fact from the spec
kind: task
status: ready
chapter: ch10
parent: T-0812
priority: normal
size: S
model: sonnet
depends: [T-0814, T-0816]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
INTRO and WIN_FACT are hard-coded in the scene. Use `spec.howToPlay` for the intro and `spec.tip` (body plus `tagLabel(tip.tag)`) for the win line, falling back to the old text when there is no tip.
## Acceptance
- [ ] A test with a custom howToPlay and tip expects them in the status text; fails first. `corepack pnpm gate` exits 0.
## Notes / DO NOT
The axis caption stays. No change to core/redshift.ts.
