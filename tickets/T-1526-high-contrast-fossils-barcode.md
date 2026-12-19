---
id: T-1526
title: High contrast for the fossil layers and barcode rows
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
Follow-up to T-1524, for the last two canvas games that ignore `data-high-contrast="true"` on `<html>`.
- FossilLayersGame (~l.32, l.295): the layers are dark browns (`0x6b4f3a` to `0xb39a7e`) on black with only a 4 px gap between them.
- StarBarcodeGame (~l.272): unpicked element rows are `0x303030` on black, so the row area is hard to see.
Read the attribute once when the game starts (the pattern in `ZoneBandGame.ts` ~l.90). When on: each fossil layer gets a 3 px white outline at alpha 1, and each unpicked barcode row gets a 2 px or wider white outline at alpha 1. Off: unchanged. The layer colours and the black-on-white star band stay as they are.
## Acceptance
- Fails first: with a mocked `document.documentElement` returning `'true'` (pattern in `ZoneBandGame.test.ts` ~l.543), the recorded draw calls include the outlines (lineStyle alpha 1, width as above, one strokeRect per layer or row); with it off, no such outlines are drawn.
- Do not change the status strings in StarBarcodeGame.ts: the QA bot test pins them (T-1523).
- Fails-first proof via a mutated copy under ~/.scratch, never in place. No new listeners, timers or textures.
