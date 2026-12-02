---
id: T-0953
title: Holding a number key in Star barcode toggles once
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/barcode/StarBarcodeGame.ts, src/game/minigames/barcode/StarBarcodeGame.test.ts]
---
## Goal
Number-key handlers (StarBarcodeGame.ts ~346-352) call toggle on every repeat, so a held key leaves the pick random; a held Enter re-checks. Ignore e.repeat for both (pattern: StringGame.ts ~244).
## Acceptance
- [ ] Test (fail first): one keydown-ONE plus one repeat leaves the element picked; a repeated Enter checks once.
- [ ] `corepack pnpm gate` exits 0.
