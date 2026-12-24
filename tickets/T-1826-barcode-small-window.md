---
id: T-1826
title: The barcode game stays readable at 200% zoom and in small windows
kind: bug
status: draft
chapter: ch04
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
Seen in screenshots while building T-1804. Both faults were there before it.

- At 200% zoom (640x360 CSS px) the strip names in `ch04.barcode` run into each other, for
  example "589.0 + 589.6 pair" into "Calcium (key 4)". With Text size largest the whole screen
  overlaps: mission, round line, strip names and the text above the buttons.
- At 960x540 with Text size largest, and at 200% zoom with normal text, the Privacy link covers
  part of the Check button.

## Acceptance
- [ ] At 640x360 CSS px, normal text, no strip name overlaps another, checked by screenshot.
- [ ] At 960x540, largest text, the Privacy link covers no button.
- [ ] A test that fails without the change.
