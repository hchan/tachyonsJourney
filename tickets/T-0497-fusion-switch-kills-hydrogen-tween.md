---
id: T-0497
title: Fusion game keeps a Hydrogen travel tween running when reduced motion switches on
kind: bug
status: draft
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
