---
id: T-0484
title: Reduced-motion contract test for every mini-game
kind: task
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/reducedMotion.contract.test.ts]
---
## Goal
Using `createSceneHarness`, build all 12 mini-games (barcode, colourpick, dodge, fossils, fusion, kitchen, platformer, ratio, spinpair, string, timing, zone) with `reducedMotion: true`, step time forward, and check that no position or scale tween runs. Then build each one with motion on, switch the `reducedMotion` registry key on, and check that running motion tweens are killed or finished. Known gaps go in a `KNOWN_FAILURES` map as `it.todo`, the same way `a11y.contract.test.ts` does it. Do not edit any game file.
## Acceptance
- [ ] A deliberately broken stub (it tweens `x` under reduced motion) fails the check.
- [ ] Every game either passes or is listed in `KNOWN_FAILURES` with a file:line reason.
- [ ] `corepack pnpm gate` exits 0.
