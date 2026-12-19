---
id: T-1569
title: Spin pair, Star kitchen and Star barcode show the howToPlay line
kind: feature
chapter: all
status: ready
priority: high
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
These games never show the chapter's `howToPlay`, so a child never learns their keys. Add a static, visible `<p>` with `spec.howToPlay` in `uiFont(1)`, copying ColourPick (src/game/minigames/colourpick, about lines 105-106). Not a live region (a11y.contract allows one per game). Leave the existing `say()` lines alone.
## Acceptance
- Fails first: one test per game finds `howToPlay` as visible DOM text after `create()`.
- The gate is green.
