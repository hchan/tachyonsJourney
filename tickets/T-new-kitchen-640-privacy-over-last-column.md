---
id: T-new
title: The Privacy link stays off the Star Kitchen's right-hand tiles in a 640x360 window
kind: bug
status: draft
chapter: ch02
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---

## Goal

In a 640x360 window at the largest text size, a right-hand tile of `ch02.kitchen` that is scrolled to the bottom of the view sits under the Privacy link, so the link covers the lower right part of the tile and of its focus ring. Seen in headless Chrome while building T-2015, before and after that change. T-2016 is the same kind of overlap at 480x270, so the two may be best built together.

## Acceptance

- [ ] A test that fails without the change.
- [ ] A picture at 640x360, largest text, shows a focused right-hand tile at the bottom of the view with its ring clear of the Privacy link.
- [ ] 1280x720 looks the same as before.

## Notes / DO NOT

- DO NOT change the rules or the focus order, shrink a hit area or add sideways scrolling.
- See how `StarBarcodeGame.ts` and `attemptPanel.ts` measure the link.
