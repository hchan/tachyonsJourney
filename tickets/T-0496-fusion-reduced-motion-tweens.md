---
id: T-0496
title: Fusion game still tweens position under reduced motion
kind: bug
status: ready
chapter: ch02
parent: none
priority: medium
size: S
model: sonnet
depends: []
files: [src/game/minigames/fusion/FusionGame.ts, src/game/actors/Hydrogen.ts, src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
`reducedMotion.contract.test.ts` (T-0484) lists fusion in `KNOWN_FAILURES`. With reduced motion on, `FusionGame.burst` (FusionGame.ts:173) still tweens a spark's `x` and `y` (to the same point, so it only fades) and `Hydrogen.launch` (Hydrogen.ts:49) still tweens travel progress `p`. Make the spark fade alpha only, and let the hydrogen jump to the centre (or fade) instead of travelling when reduced motion is on.
## Acceptance
- [ ] The fusion `reduced` entry is removed from `KNOWN_FAILURES` and the test passes.
- [ ] `corepack pnpm gate` exits 0.

## Also covers T-0497

Same files: also make a running Hydrogen travel tween finish or be killed when reduced motion switches on mid-game (FusionGame.ts:111, Hydrogen.ts:49), and turn both fusion KNOWN_FAILURES todos into real passing tests.
