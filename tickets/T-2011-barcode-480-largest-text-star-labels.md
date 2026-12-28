---
id: T-2011
title: At 480x270 with the largest text, the corner buttons cover the barcode game's star labels
kind: bug
status: ready
chapter: ch04
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1990]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---

## Goal

In a 480x270 window with the largest text size, `ch04.barcode` shows the Hint button, the Menu button and the sound caption over the "The mystery star" label, the "nanometres (nm)" caption and the round line. Once the game is won, the large "Keep going" button covers the "The mystery star" label. High contrast has the same fault with Hint, Menu and the caption. The four element rows and their names are clear (T-1990). Seen in the T-1990 pictures.

## Acceptance

- [ ] At 480x270 with the largest text, no button or caption covers the star's label, its scale caption or the round line, checked by screenshot.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Layouts from 960x540 up must look the same.
