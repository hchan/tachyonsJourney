---
id: T-1806
title: The star kitchen tiles stay reachable at the largest text size
kind: bug
status: ready
chapter: ch02
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch02.kitchen` the tile grid is pushed below the window and nothing scrolls, in every state (as it opens, after a miss, with the miss panel):

- 1280x720: all 25 tiles are cut off or wholly out of view.
- 1024x768: rows 3 to 5 cannot be reached.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, every tile is in the window, or can be scrolled to, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] `corepack pnpm qa textmax --local` reports nothing for this game once its line in `KNOWN` is taken out by hand. Undo that edit before committing: T-1814 clears the list.
- [ ] Gate green.
