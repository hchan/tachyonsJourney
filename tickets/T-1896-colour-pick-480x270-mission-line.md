---
id: T-1896
title: The mission line does not cover the colour pick game in a 480x270 window at the largest text
kind: bug
status: ready
chapter: ch04
parent: none
priority: low
size: S
model: sonnet
depends: [T-1886, T-1906]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
Seen in headless screenshots and measurements while building T-1886. At 480x270 with Text size
largest, the mission line wraps to five lines and fills most of the window. T-1886 keeps one row of
particle buttons in view there, so the line is still drawn over the top of that row and over the
wrong-pick hint. 640x360 and up are clean.

## Acceptance
- [ ] At 480x270, Text size largest, no game text or particle button is drawn under the mission line, at the start of a round and after a wrong pick.
- [ ] The buttons and the wrong-pick hint can still be reached and read.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change any wording.
- The mission line is shared code (`MiniGameScene`). If the fix belongs there, widen `files` first.
