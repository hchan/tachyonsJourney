---
id: T-2090
title: Remove the unused red ball image and the test leftovers of the fusion balls
kind: task
status: ready
chapter: ch02
parent: T-1933
priority: low
size: M
model: sonnet
depends: [T-1968]
files: [src/game/assets.ts, public/assets/img/redBall.png, public/assets/LICENSES.md, docs/ASSET-LICENSES.md, src/game/minigames/frameMotion.contract.test.ts, src/game/minigames/highContrast.contract.test.ts, src/game/minigames/fusion/FusionGame.test.ts]
---

## Goal

After T-1968 no scene draws `redBall`, but `assets.ts` still has Preload fetch it. Two contract tests also keep lines for parts of the `Hydrogen` actor that are gone: `frameMotion.contract.test.ts` sets `harry.proton`, and the fake actor in `highContrast.contract.test.ts` has `setHeavy`.

## Acceptance

- [ ] Nothing loads or lists `redBall`, and the asset tests pass.
- [ ] The two contract tests no longer mention `proton` or `setHeavy`, and still pass.
- [ ] `FusionGame.test.ts` (near line 659) also asserts that the neutron picture follows Harry when he moves.

## Notes / DO NOT

- DO NOT touch `legacy/`. `blueBall` is still the electron.
