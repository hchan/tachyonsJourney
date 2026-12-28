---
id: T-2015
title: Show the whole focus ring on the Star Kitchen's end columns at 640x360 with the largest text
kind: bug
status: ready
chapter: ch02
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1989]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

At 640x360 with the largest text the grid leaves about 2px at each side of the view, and the focus ring needs 5px. So the ring of the first and last columns is cut by about 3px. T-1989 closes up the columns only when the grid is at least as wide as the view, which leaves this size as it was.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 640x360, largest text, shows the whole ring on the first and last columns.
- [ ] No tile shrinks and 1280x720 looks the same as before.

## Notes / DO NOT

- DO NOT change the rules or the focus order.
