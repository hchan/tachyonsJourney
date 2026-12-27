---
id: T-1990
title: At 480x270 the barcode game's text covers the element rows
kind: bug
status: draft
chapter: ch04
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1979]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---

## Goal

In a 480x270 window (1920x1080 at 400% zoom), normal text, `ch04.barcode` draws the how-to-play and status lines over the four element rows and their names. The Check button wraps to a second row, which pushes the text block up. So the player cannot read the rows to compare them with the star. High contrast has the same fault. Seen while taking pictures for T-1979, before and after that change.

## Acceptance

- [ ] At 480x270 with all four rows picked, no text or button covers a row or its name, checked by screenshot in normal and high contrast.
- [ ] A test that fails without the change.

## Notes / DO NOT

- Layouts from 960x540 up must look the same.
