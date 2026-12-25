---
id: T-1919
title: A right-click or ctrl-click does not steer in the dodge games
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1905]
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---

## Goal

Found by the leak review of T-1905, from reading the code; not reproduced in a browser. In `ch01.game` and `ch11.game`, `pointerdown` accepts any mouse button, both on the canvas and on the scrolling words. If the browser's context menu swallows the `pointerup`, the ship may keep following the mouse with no button held. T-1811 fixed the same thing in the zone games.

## Acceptance

- [ ] Reproduce it first in headless Chrome, or say that it could not be reproduced. The fix below is wanted either way.
- [ ] A right press or a ctrl-click starts no steering, on the canvas or on the scrolling words. The main button, touch and pen still steer.
- [ ] On the scrolling words, losing the pointer capture (`lostpointercapture`) ends the drag.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT

- Follow the way the zone games do it since T-1811.
- DO NOT change the layout or any wording.
