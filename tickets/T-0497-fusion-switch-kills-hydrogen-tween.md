---
id: T-0497
title: Fusion game keeps a Hydrogen travel tween running when reduced motion switches on
kind: bug
status: done
chapter: ch02
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/fusion/FusionGame.ts, src/game/actors/Hydrogen.ts, src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
`FusionGame.onReducedMotionChange` (FusionGame.ts:111) only snaps the burst sparks. A Hydrogen travel tween started at Hydrogen.ts:49 keeps running after the registry `reducedMotion` key switches on. Snap it to its end state (and still call its arrival callback) on the switch.
## Acceptance
- [ ] The fusion `switch` entry is removed from `KNOWN_FAILURES` and the test passes.
- [ ] `corepack pnpm gate` exits 0.

## Closed (T-0831, 2026-12-01)
Met: `KNOWN_FAILURES` in src/game/minigames/reducedMotion.contract.test.ts is empty, so the fusion switch check passes.
