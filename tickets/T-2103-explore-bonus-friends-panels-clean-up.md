---
id: T-2103
title: Bonus games and Friends panels clean up after a throwing open
kind: bug
status: draft
chapter: none
parent: none
priority: low
size: M
model: sonnet
depends: [T-2102]
files: [src/game/ui/BonusGamesPanel.ts, src/game/ui/BonusGamesPanel.test.ts, src/game/ui/FriendsPanel.ts, src/game/ui/FriendsPanel.test.ts]
---

## Goal

`openBonusGamesPanel` and `openFriendsPanel` add a `keydown` listener to the document, append their overlay and then
focus, with no `try`. Explore opens both and catches a throw: it brings the hub back, but it has no handle, so the sub
panel's listener stays, and after a focus throw so does its overlay. Do what T-2102 did for the three Title panels:
remove the overlay and listeners, then rethrow, without calling `onClose`. Read from the code; not reproduced in a test.

## Acceptance

- [ ] Failing-first test for each panel: a throw late in the open leaves no overlay and no document listener.
- [ ] The error still reaches the caller, and `onClose` is not called.
