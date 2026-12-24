---
id: T-1880
title: Star Kitchen shows its winning line twice
kind: bug
status: ready
chapter: ch02
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
On a win, `celebrate()` in `ch02.kitchen` writes the same line into the message pinned above the tiles and into the fact line below them, so the child sees the whole paragraph twice (seen in the T-1865 win screenshots). Show it once.

## Acceptance
- [ ] A test that fails without the change: after a win the line is in one visible place only.
- [ ] A screen reader still gets the line once with the win (the live line, which also describes "Keep going").
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change the wording of the line or of the science fact.
