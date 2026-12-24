---
id: T-1874
title: Show the colour pick round line and hint on screen at the largest text size
kind: bug
status: ready
chapter: ch04
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1866]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
Found while building T-1866. At the largest text size the status line of `ch04.game` sits below the fold during play: at y 747-793 in a 1280x720 window, and clipped by the stage at 1024x768. A player does not see the round number, "Which one is Garry?" or the hint after a wrong pick unless they scroll. T-1866 moves only the win line.

The win line is also placed only once, on the win (`ColourPickGame.ts`), so raising Text size in Settings before pressing Keep going may push it below the fold again (from reading, not reproduced).

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the round line and the wrong-pick hint are on screen without scrolling, and every particle button can still be reached.
- [ ] The win line stays on screen when Text size is raised after the win.
- [ ] A test that fails without the change.
- [ ] Before and after headless screenshots.
- [ ] Gate green.

## Notes / DO NOT
- Normal text looks the same as before.
- DO NOT change any wording.
