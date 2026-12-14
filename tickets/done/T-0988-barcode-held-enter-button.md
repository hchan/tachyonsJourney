---
id: T-0988
title: Star barcode: a held Enter on a focused element button toggles once
kind: bug
chapter: none
parent: none
status: dropped
priority: normal
size: S
model: sonnet
depends: [T-0964]
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts, src/game/minigames/heldKey.contract.test.ts]
---
## Goal
T-0953 guarded the number keys and a bare Enter, but the element buttons (makeButton) still click on every Enter auto-repeat when focused, so a held Enter toggles the element on and off. Swallow Enter/Space repeats in makeButton (pattern: attemptPanel.ts button()). Then delete the `StarBarcodeGame` entry from KNOWN_GAPS in heldKey.contract.test.ts (it turns red when the bug is fixed).
## Acceptance
- [ ] Test (fail first): Enter plus 5 repeats on a focused element button leaves it toggled once.
- [ ] `corepack pnpm gate` exits 0.

## Notes
Already done by T-0991.
