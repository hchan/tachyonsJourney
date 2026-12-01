---
id: T-0150
title: Pure audio recipes, mix maths and MASTER_CAP
kind: feature
status: review
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/core/audio/recipes.ts, src/core/audio/mix.ts, src/core/audio/recipes.test.ts]
---
## Goal
Typed data for code-made sound: ToneLayer, NoiseLayer, CueRecipe {id, layers, reducedLayers?, caption}, PadRecipe. MASTER_CAP = 0.25. Pure helpers envelopeAt, scheduleFor(recipe, reduced), clampMaster, transientsInWindow. No DOM or AudioContext types; everything a function of time.

## Acceptance
- [ ] Tests: clampMaster never above 0.25; envelope ends at 0 after release; reduced schedule has no attack under 150 ms; every cue has a non-empty caption.
- [ ] depcruise green (no DOM, Phaser, three).
