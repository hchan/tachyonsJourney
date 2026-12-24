---
id: T-1817
title: The star kitchen message stays in view with the tiles at the largest text size
kind: bug
status: ready
chapter: ch02
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1806]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
Found while building T-1806, Text size largest, 1280x720 and 1024x768.

The game area now scrolls, so every tile can be reached. The message line sits above the grid, so once the player has scrolled down to the tiles it is out of view. This includes the hint after the first miss and the line saying which tile is picked. Screen readers still get it from the live region; a sighted player has to scroll up to read it.

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, a new message can be read while the picked tiles are on screen, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] The layout at normal text size looks the same as before.
- [ ] Gate green.

## Notes / DO NOT
- Keep exactly one `aria-live="polite"` region.
