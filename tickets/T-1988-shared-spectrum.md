---
id: T-1988
title: Move the rainbow colours out of the barcode game and test the redshift strips
kind: cleanup
status: draft
chapter: all
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1958, T-1979]
files: [src/game/minigames/spectrum.ts, src/game/minigames/spectrum.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---

## Goal

The redshift game imports `spectrumColour` from the barcode game's scene file, so a change there can break it. Move the function and its colour table to a shared `src/game/minigames/spectrum.ts`. From the leak review of T-1958.

## Acceptance

- [ ] Neither game imports the other; the colours on screen are unchanged.
- [ ] Redshift tests cover the strip picture being removed on shutdown and across two restarts, and repainted in round 2.
- [ ] A redshift test checks white text on the card fill is at least 4.5:1 and the card border at least 3:1.
- [ ] Gate green.
