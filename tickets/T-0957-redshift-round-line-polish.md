---
id: T-0957
title: Redshift round line respects UI scale; tighter round-2 tests
kind: bug
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-0936]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
Review nits from T-0936: the round `<p>` (RedshiftGame.ts ~285) uses a fixed `top:12px` and ignores `--ui-scale`; position it clear of the mission line and the Menu/Hint buttons (use `MISSION_CLEAR` as PlatformerGame.ts does). Remove the duplicate `this.order = [...this.initial]` (~176). Assert round 2 uses seed+1 and that winSparkle gets the reduced-motion argument (`toHaveBeenCalledWith`).
## Acceptance
- [ ] Tests (fail first): round line top uses MISSION_CLEAR; winSparkle called with reduced=true when reduced motion is on; round 2 order matches makeRound(seed+1, n).
- [ ] `corepack pnpm gate` exits 0.
