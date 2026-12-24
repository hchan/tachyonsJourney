---
id: T-1857
title: The zone games work with Hint on either side and rest after a win
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1846]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
Two small faults in the shared zone game.
- T-1841 will move Hint to the top-left corner in small windows. The layout here (around lines 412-421) assumes Hint is on the right, and would work out a side margin almost as wide as the picture. Measure Hint and Menu wherever they are.
- After a win, the arrow keys and the Weaker, Stronger and Shoot buttons still answer, so the live line can announce a new strength over the win message while "Keep going" waits. Found in the T-1846 review.

## Acceptance
- [ ] A test that fails first: with Hint on the left, the words keep a sensible width.
- [ ] A test that fails first: after a win, keys, buttons and drags change nothing and the live line keeps the win message.
- [ ] Screenshots at 1280x720 and 1024x768, normal and largest text, look the same as before during play.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT move Hint here; T-1841 does that.
- Focus must not be lost if a button is disabled while it has focus.
