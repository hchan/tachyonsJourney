---
id: T-1009
title: Name keys in aria-keyshortcuts on the Spin and Barcode mini-game buttons
kind: task
chapter: none
parent: T-1006
status: dropped
priority: low
size: S
model: sonnet
depends: [T-1006]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, src/game/minigames/ariaKeyshortcuts.contract.test.ts]
---
## Goal
In ariaKeyshortcuts.contract.test.ts, Spin and Barcode are EXEMPT as known gaps. In Spin, arrow keys answer directly, so each "Spin <dir>" button stands for one arrow key. In Barcode, keys 1-4 toggle the four element buttons and Enter is Check. Set `aria-keyshortcuts` on those buttons (kept across shutdown then create), add tests, and move both games to CHECKED. Kitchen, Fossils and ColourPick keys only move focus, so they stay exempt.

## Notes
Superseded by T-1010.
