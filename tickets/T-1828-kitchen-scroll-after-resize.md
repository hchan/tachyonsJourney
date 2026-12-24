---
id: T-1828
title: The star kitchen keeps the focused tile in view after a resize and after Try again
kind: bug
status: ready
chapter: ch02
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1817]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
Three gaps found in the review of T-1817.

1. `keepMessageInView()` runs only from `say()` and `move()`. After the window or the text size changes, the pinned message can keep stale scroll padding, or stay pinned when it is too tall and cover every tile. Watch the scrolling area and the message with a `ResizeObserver` (guard for environments without one) and also the scale manager's `resize` event, since the observer ignores position changes.
2. After "Try again" or "Try it easier", `resetAttempt()` focuses a tile without calling `reveal()`, so a partly covered tile stays partly covered.
3. When arrowing down, a tile lands flush with the bottom edge and the lower part of its focus ring may be cut off (suspected from the code: check by screenshot first).

## Acceptance
- [ ] Tests that fail without the change for 1 and 2.
- [ ] Observer disconnected, listener removed and pending frames cancelled on teardown, tested over two restarts.
- [ ] The watcher's own layout change cannot set it off again without end.
- [ ] Screenshots at the largest text, 1280x720 and 1024x768: the bottom row focused by arrow keys shows its whole ring; the window made smaller mid-game still shows the focused tile.
- [ ] Normal text looks the same as before. Gate green.
