---
id: T-0991
title: Held Enter on focused barcode and colour-pick buttons acts once (re-files T-0988, T-0989)
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-0964]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/minigames/heldKey.contract.test.ts]
---
## Goal
Re-files the drafts T-0988 and T-0989 as one ticket (both edit heldKey.contract.test.ts). Star barcode element buttons (makeButton) and colour-pick particle buttons (buildParticleButton) click on every Enter/Space auto-repeat when focused. Swallow repeats on those buttons (pattern: attemptPanel.ts button(); register the click listener last, the test fakes keep only the last listener). Then delete both entries from KNOWN_GAPS in heldKey.contract.test.ts.
## Acceptance
- [ ] Tests (fail first): Enter plus 5 repeats on a focused element button toggles once; on a focused particle button picks once.
- [ ] KNOWN_GAPS no longer lists StarBarcodeGame or ColourPickGame.
- [ ] `corepack pnpm gate` exits 0.
