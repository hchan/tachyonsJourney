---
id: T-1866
title: Show "You found Garry!" on screen at the largest text size
kind: bug
status: draft
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1846]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
At the largest text size the `ch04.game` win line sits below the fold: off screen at 1280x720 and clipped at 1024x768. A player who wins sees the Keep going button but not the line, unless they scroll. Before T-1846 the game moved on at once, so this did not show.

## Acceptance
- [ ] After a win at largest text, at 1280x720 and 1024x768, "You found Garry!" is on screen without scrolling.
