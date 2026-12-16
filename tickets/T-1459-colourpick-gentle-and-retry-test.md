---
id: T-1459
title: ColourPick tests cover the gentle level and retry reseed
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
The test file never exercises gentle or retry. Tests only; do not edit the game. A gentle init deals 4 particle buttons (core colourpick.ts:29). Try it easier from round 2 keeps round 2 and shows 4. Retry deals a different round (compare the round object or seed, not button order) at the same round index (ColourPickGame.ts:114-127).
Fails first: hard-code `'normal'` at :125 or drop `this.attempt * ROUND_COUNT`; the new tests go red.
