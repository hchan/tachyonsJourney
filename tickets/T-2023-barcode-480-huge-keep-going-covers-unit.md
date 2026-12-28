---
id: T-2023
title: At 480x270 with huge text, Keep going covers the start of the barcode game's nanometres label
kind: bug
status: draft
chapter: ch04
parent: T-1933
priority: low
size: S
model: sonnet
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---

## Goal

In a 480x270 window with the huge text size (one step under the largest), after a win in `ch04.barcode` the "Keep going" button covers the start of the "nanometres (nm)" label. Measured in screen px: the button ends at x 103 and y 62, and the label starts at x 96 and y 56. It was there before T-2019, which changes only the layout for the largest text.

## Acceptance

- [ ] At 480x270 with huge text, no button covers any part of "nanometres (nm)", checked by screenshot after a win.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Layouts from 960x540 up must look the same.
