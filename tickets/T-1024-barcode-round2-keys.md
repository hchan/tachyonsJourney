---
id: T-1024
title: Barcode round 2 keeps its key names
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
After solving round 1 (normal difficulty), assert the element buttons still have aria-keyshortcuts 1..4 and Check has Enter. Fail-first: temporarily remove the attribute on new round and see the test go red, then restore.

Test-only: change no game code. Verify first that the gap still exists on master; if it does not, make no commit and report that.
