---
id: T-1886
title: The mission line does not draw over the colour pick game's scrolled text in a very small window
kind: bug
status: draft
chapter: ch04
parent: none
priority: low
size: S
model: sonnet
depends: [T-1874]
files: [src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
Seen in screenshots while building T-1874. In a 640x360 window with Text size largest, `ch04.game`
is taller than the window, and its text scrolls under the fixed mission line, so the two are drawn
on top of each other. The mission line also covers the top of the particle buttons after a wrong
pick. This happened before T-1874 too, and by more.

## Acceptance
- [ ] At 640x360, Text size largest, no game text or particle button is drawn under the mission line, at the start of a round and after a wrong pick.
- [ ] The wrong-pick hint stays on screen and clear of the Privacy link.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- DO NOT change any wording.
