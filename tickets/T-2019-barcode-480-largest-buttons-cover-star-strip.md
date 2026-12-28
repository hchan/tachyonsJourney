---
id: T-2019
title: At 480x270 with the largest text, the corner buttons cover the ends of the barcode game's mystery star
kind: bug
status: draft
chapter: ch04
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2011]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---

## Goal

In a 480x270 window with the largest text size, the Hint button (after a win, "Keep going") and the Menu button cover both ends of the mystery star strip in `ch04.barcode`, including some of its dark lines. The player needs those lines to compare the star with the element rows. T-2011 moved the text round the star clear, but left the art and hit areas alone.

## Acceptance

- [ ] At 480x270 with the largest text, no button covers any part of the mystery star strip, checked by screenshot, mid-play and won.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Layouts from 960x540 up must look the same.
- Buttons stay at least 44px.
