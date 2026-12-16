---
id: T-1458
title: Star barcode tests cover Try it easier from round 2 and both miss hints
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
The "easier" branch (StarBarcodeGame.ts:137-140, back to round 1 with a simpler star) and `missLine` (:235-245) are untested beyond `/not quite/`. Tests only; do not edit the game. Win round 1, miss in round 2, press Try it easier: one element, one round to win. Add miss tests: an extra pick shows "adds a line the star does not have"; a missing pick shows "Look near <nm> nm".
Fails first: remove the :137-140 branch or the `hasExtra` text; the new tests go red.
