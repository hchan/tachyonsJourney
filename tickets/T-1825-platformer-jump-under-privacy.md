---
id: T-1825
title: The Privacy link stays off the Jump button at normal text size
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1823]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
In `ch03.game` and `ch08.game` the "Privacy" link also sits over the Jump button at Text size normal, wherever the game canvas reaches the bottom of the window: 1280x720, 960x540 and 640x360 at 2x (200% zoom). At 1280x720 the button is x 1196-1268, y 636-708 and the link x 1209-1272, y 668-712. At 1024x768 (letterboxed) they are clear.

T-1807 moves Jump aside at large and largest text only, because it was to leave the normal-size layout as it was. `fit()` in `PlatformerGame.ts` has the move; it is gated on `big`.

Also, from the T-1823 review: in `ch08.game` a text box too tall for its room keeps its Tab stop and takes the pointer while it is hidden (opacity 0) under the miss or hint panel. While it is hidden, give it `tabIndex = -1` and `pointerEvents = 'none'`, also when `fit()` runs on a resize, and put both back when the panel closes.

## Acceptance
- [ ] The hidden text box is not a Tab stop, even after a resize, and is one again when the panel closes. A test that fails without the change.
- [ ] At normal text, 1280x720, the Jump button is clear of the Privacy link, checked by screenshot.
- [ ] A test that fails without the change.
