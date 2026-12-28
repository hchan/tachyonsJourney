---
id: T-1989
title: Show a whole Star Kitchen tile at 480x270 with the largest text
kind: bug
status: ready
chapter: ch02
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1983]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

At 480x270 with the largest text the board's scroll area is 78px tall, and a tile is 88x96, because "He-3" wraps to two lines there. So no tile can be seen whole. Before T-1983 the H and D tiles were 66x66 there until a He-3 joined their row; the He-3 tiles were already 88x96. Keeping the columns even without wrapping would make the grid 619px wide in a 465px view.

## Acceptance

- [ ] At 480x270 with the largest text, a tile and its focus ring can be seen whole.
- [ ] No hit area shrinks, no label changes, no tile moves when a He-3 appears, and nothing scrolls sideways.
- [ ] A test or a browser measurement that fails without the change.

## Notes / DO NOT

- DO NOT change the rules or the focus order.
