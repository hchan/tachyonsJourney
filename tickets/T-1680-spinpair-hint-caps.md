---
id: T-1680
title: SpinPair hint uses all-caps SAME and DOWN; use normal case or CSS capitals (UP stays, the 3+ rule never flags it)
kind: code
status: ready
chapter: ch01
parent: none
priority: low
size: S
model: sonnet
depends: [T-1676]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts, src/game/minigames/kindWords.contract.test.ts, docs/MINIGAMES.md]
---
## Goal
The caps check in kindWords.contract.test.ts allow-lists SAME and DOWN for SpinPairGame.ts because the hints write them in capitals for emphasis ("Yours is found in the SAME direction", "When hers is UP, yours is found DOWN"). Screen readers may spell these out. Reword, or emphasise with bold or CSS. UP is not changed: it is two letters, so the 3+ rule never flags it. Then remove the two allow-list entries.

Wording (decided by the main session 2026-12-20 under the owner's autonomy rule): plain lower case, no CSS. "Her partner spins the same way. Yours is found in the same direction as hers." and "Her partner spins the opposite way. When hers is up, yours is found down." Update the quotes in SpinPairGame.test.ts and docs/MINIGAMES.md to match. Leave the key-name map at lines 36-37 alone.

## Acceptance
- [ ] With the two allow entries removed and before the reword, the caps test fails (it flags SAME and DOWN).
- [ ] After the reword, whole-folder vitest on src/game, typecheck and lint pass.
