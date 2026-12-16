---
id: T-1455
title: EndingChoiceScene keeps the forced reduced-motion flag on a live change
kind: code
chapter: none
status: dropped
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
EndingChoiceScene.ts:106 sets the initial value to `readReducedMotion(registry) || data.reducedMotion`, but the live handler at :110 does `this.reduced = value`, dropping a forced `data.reducedMotion === true`. Recompute with the same OR on a live change. First read how `data.reducedMotion` is documented/passed (Director/ending flow); if it is only an initial hint and not meant to win over the setting, stop and report instead of editing. Do not edit Director.ts.
Fails first: start with `data.reducedMotion = true`, emit the registry change to false, assert the effective reduced value is still true.

## Outcome
Dropped (builder, checked 2026-12-16): `data.reducedMotion` is the saved player setting (Director.ts:447), not a forced override. The registry value already wins by design, so a player can switch reduced motion off live. No change needed.
