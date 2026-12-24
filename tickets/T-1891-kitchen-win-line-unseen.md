---
id: T-1891
title: Star Kitchen's winning line can be out of sight in a small zoomed window
kind: bug
status: ready
chapter: ch02
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1880]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
In a 640x360 window at the largest text size the message above the tiles is too tall to stay pinned, so it scrolls with the rest. A win made among the lower rows leaves it wholly above the view: the child sees tiles and "Keep going", and has to scroll up to read the line (seen in the T-1880 win screenshots).

## Acceptance
- [ ] A test that fails without the change: on a win with an unpinned message, the message is brought into view.
- [ ] The line stays in one place only (T-1880).
- [ ] Gate green.

## Notes / DO NOT
- DO NOT change the wording of the line or of the science fact.
