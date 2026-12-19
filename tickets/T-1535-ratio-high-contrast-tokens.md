---
id: T-1535
title: Ratio game tokens use shape, not colour, in high contrast
kind: code
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
The dark-matter (0x3355ff) and dark-energy (0xff9922) tokens ignore high contrast (RatioMixerGame.ts ~l.275-291). In high contrast draw dark matter as filled white dots and dark energy as white 3 px rings, so shape tells them apart. Normal mode unchanged.
## Acceptance
- Fails first: a test that in high contrast the two token kinds are drawn differently (fill vs stroke) and both in white.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
