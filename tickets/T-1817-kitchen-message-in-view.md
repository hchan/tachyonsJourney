---
id: T-1817
title: The star kitchen shows which tile has keyboard focus, and keeps its message in view at large text
kind: bug
status: ready
chapter: ch02
parent: none
priority: high
size: S
model: sonnet
depends: [T-1806]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
Two problems in one file.

**1. No focus ring (found by the T-1815 review).** `draw()` sets an inline `outline: none` on every unpicked tile, and a dashed white outline on the picked one. Inline styles beat the page's yellow `:focus-visible` ring in `index.html`, so at normal contrast a keyboard player cannot see which tile they are on, at any text size. Stop using `outline` for the picked look (a border or box-shadow can carry the dashed or double edge; keep the tick), and never set `outline` inline on a tile.

**2. The message goes out of view.** Found while building T-1806, Text size largest, 1280x720 and 1024x768.

The game area now scrolls, so every tile can be reached. The message line sits above the grid, so once the player has scrolled down to the tiles it is out of view. This includes the hint after the first miss and the line saying which tile is picked. Screen readers still get it from the live region; a sighted player has to scroll up to read it.

## Acceptance
- [ ] At normal contrast, a focused tile shows the yellow ring, both picked and unpicked, checked by screenshot after moving with the arrow keys.
- [ ] A picked tile still looks picked without relying on colour, and tiles do not change size or shift when picked.
- [ ] A test fails if a tile gets an inline `outline`.
- [ ] At largest text, 1280x720 and 1024x768, a new message can be read while the picked tiles are on screen, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] The layout at normal text size looks the same as before.
- [ ] Gate green.

## Notes / DO NOT
- Keep exactly one `aria-live="polite"` region.
