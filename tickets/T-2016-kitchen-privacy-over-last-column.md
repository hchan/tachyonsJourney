---
id: T-2016
title: The Privacy link stays off the Star Kitchen's right-hand tiles in small windows
kind: bug
status: ready
chapter: ch02
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

In a 480x270 window at the largest text size, the Privacy link (x 389 to 472, y 218 to 262) covers the lower right part of a tile in the right-hand column of `ch02.kitchen`. About the top 54px of that tile can still be clicked.

Five columns of 89px tiles cannot fit to the left of the link, and a 96px tile cannot fit above it under the mission line. So a fix in the kitchen alone needs a different arrangement, or the link has to move at this size (`index.html`, which `files` does not list). Seen in headless Chrome while building T-1989; the link covered this column before T-1989 too.

In a 640x360 window at the largest text size, a right-hand tile scrolled to the bottom of the view also sits partly under the link, with the lower right part of its focus ring. Higher in the view the tile is clear. Seen in headless Chrome while building T-2015, before and after that change.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 480x270, largest text, shows a tile of each column and its focus ring clear of the Privacy link.
- [ ] A picture at 640x360, largest text, shows a focused right-hand tile at the bottom of the view with its ring clear of the Privacy link.
- [ ] 1280x720 looks the same as before.

## Notes / DO NOT

- DO NOT change the rules or the focus order, shrink a hit area or add sideways scrolling.
- See how `StarBarcodeGame.ts` and `attemptPanel.ts` measure the link.
