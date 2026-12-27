---
id: T-1983
title: Star Kitchen tiles stay bright and keep their place when two fuse
kind: bug
status: ready
chapter: ch02
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1955]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

A column widens when a He-3 tile appears in it, because "He-3" is longer than "H" and "D". The other tiles move sideways under the pointer. Give every column the width of the widest label, so no tile moves when two fuse.

When two tiles fuse, both buttons fade as a whole, so the focus ring on the new tile dims for a moment. Fade the picture inside the tile instead. A second fuse within 350 ms also stops the first fade (`animateMerge` in `StarKitchenGame.ts`), and nothing restores the first pair, so those tiles can stay faint or nearly invisible. This was found by reading the code, not reproduced. All three problems were there before T-1955.

## Acceptance

- [ ] Before and after pictures at 1280x720, 640x360 and the largest text, with and without a He-3 on the board; no tile changes place or size.
- [ ] During a fuse, the focused button and its ring stay at full opacity.
- [ ] Two fuses in quick succession leave every tile at full opacity.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- DO NOT shrink any hit area, and do not change the labels, rules or focus order.
