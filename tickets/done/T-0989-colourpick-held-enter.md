---
id: T-0989
title: Colour pick: a held Enter on a focused particle button picks once
kind: bug
chapter: none
parent: none
status: dropped
priority: normal
size: S
model: sonnet
depends: [T-0964]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts, src/game/minigames/heldKey.contract.test.ts]
---
## Goal
The particle buttons (buildParticleButton) have no repeat guard, so a held Enter on the focused button clicks on every auto-repeat and picks again (each round re-focuses the first button). Swallow Enter/Space repeats on the button (pattern: attemptPanel.ts button()). Then delete the `ColourPickGame` entry from KNOWN_GAPS in heldKey.contract.test.ts (it turns red when the bug is fixed).
## Acceptance
- [ ] Test (fail first): Enter plus 5 repeats on a focused particle button picks once.
- [ ] `corepack pnpm gate` exits 0.

## Notes
Already done by T-0991.
