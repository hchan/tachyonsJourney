---
id: T-1831
title: The redshift cards hold their words at 200% zoom with normal text
kind: bug
status: ready
chapter: ch10
parent: none
priority: low
size: S
model: sonnet
depends: [T-1835]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
Found while building T-1808. In the redshift game at 640x360 with device scale factor 2 (a 1280x720 window at 200% zoom) and the normal text size, the words on the galaxy cards run past the bottom of the cards by 9 to 26 px. This happens without the T-1808 change too: the stacked layout only comes in at the large and largest text sizes.

## Acceptance
- [ ] At 640x360 with normal text, each card's words stay inside the card, checked by screenshot.
- [ ] A test that fails without the change.
