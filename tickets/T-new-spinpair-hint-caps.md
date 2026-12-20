---
id: T-new
title: SpinPair hint uses all-caps SAME, UP and DOWN; use normal case or CSS capitals
kind: code
status: draft
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1676]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/kindWords.contract.test.ts]
---
## Goal
The caps check in kindWords.contract.test.ts allow-lists SAME and DOWN because the SpinPair hints write them in capitals for emphasis ("Yours is found in the SAME direction", "When hers is UP, yours is found DOWN"). Screen readers may spell these out. Reword or emphasise with bold/CSS, then remove the two allow-list entries.

## Acceptance
- Allow-list entries SAME and DOWN removed; whole-folder vitest on src/game, typecheck and lint pass.
