---
id: T-0485
title: Add the three bonus games to the a11y contract
kind: task
status: ready
chapter: all
parent: T-0478
priority: normal
size: S
model: sonnet
depends: [T-0482, T-0455]
files: [src/game/minigames/a11y.contract.test.ts, src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/fossils/FossilLayersGame.ts]
---
## Goal
The a11y contract builds only 9 games. Add barcode, kitchen and fossils. Fix any failing check in that game's own file: exactly one `aria-live="polite"` region, every button has a name, and a control has focus after `build()`.
## Acceptance
- [ ] The three games run all three checks, with no new `KNOWN_FAILURES` entries.
- [ ] `corepack pnpm gate` exits 0.
