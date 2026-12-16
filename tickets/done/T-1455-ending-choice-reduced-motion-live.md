---
id: T-1455
title: EndingChoiceScene keeps the forced reduced-motion flag on a live change
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
EndingChoiceScene.ts:106 sets the initial value to `readReducedMotion(registry) || data.reducedMotion`, but the live handler at :110 does `this.reduced = value`, dropping a forced `data.reducedMotion === true`. Recompute with the same OR on a live change. First read how `data.reducedMotion` is documented/passed (Director/ending flow); if it is only an initial hint and not meant to win over the setting, stop and report instead of editing. Do not edit Director.ts.
Fails first: start with `data.reducedMotion = true`, emit the registry change to false, assert the effective reduced value is still true.
