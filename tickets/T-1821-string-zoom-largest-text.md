---
id: T-1821
title: The string game fits at 200% zoom with the largest text
kind: bug
status: draft
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1810]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1810. In `ch12.game` at a 640x360 window (1280x720 at 200% zoom) with Text size largest, the text block is taller than the screen. It covers the mission line, the string and the beads. The string and beads show only dimly through its backing, and the top of the backing is off screen.

The text already filled this screen before T-1810, printed straight over the mission line and the string.

## Acceptance
- [ ] A screenshot at 640x360, device scale 2, largest text: the mission line, the string and the beads are not covered, and all the text can be read.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- Making the column wider is not enough: it already uses nearly the whole width at this size.
- DO NOT shrink the text below the player's chosen size.
