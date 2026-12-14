---
id: T-1010
title: Name keys in aria-keyshortcuts on the Spin and Barcode mini-game buttons
kind: task
chapter: none
parent: T-1006
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, src/game/minigames/ariaKeyshortcuts.contract.test.ts]
---
## Goal
Re-filed from T-1009 (a draft already on master, which dispatch refuses). Main-session decision 2026-12-14.
In ariaKeyshortcuts.contract.test.ts, Spin and Barcode are EXEMPT as known gaps. In Spin, arrow keys answer directly, so each "Spin <dir>" button stands for one arrow key. In Barcode, keys 1-4 toggle the four element buttons and Enter is Check. Set `aria-keyshortcuts` on those buttons (kept across shutdown then create), add tests, and move both games to CHECKED. Kitchen, Fossils and ColourPick keys only move focus, so they stay exempt.
