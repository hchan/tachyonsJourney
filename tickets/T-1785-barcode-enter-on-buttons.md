---
id: T-1785
title: Enter on Close does not also check the star barcode
kind: fix
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
From the review of T-1775. In the barcode game, Enter on Hint or on the hint's Close button also checks the answer, so closing a hint can cost a miss. `onEnter` only ignores the game's own buttons.

- Ignore Enter whose target is any button, as `RedshiftGame.ts` does. Keep reading the event's target, not the focused element: a bare Enter must still check (see the comment on `onEnter`).

## Acceptance
- Fails first: Enter with a Close or Hint button as its target checks nothing and counts no miss.
- A bare Enter still checks once.
- Gate green, including build.
