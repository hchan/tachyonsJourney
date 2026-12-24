---
id: T-1875
title: Hide the "You did it!" toast when the player presses Keep going
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1867, T-1865, T-1878]
files: [src/game/ui/WinMoment.ts, src/game/ui/WinMoment.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
The win toast picks its spot from what is on screen at the moment of the win. If Keep going is pressed while it is still up, it stays in that spot over the next screen, where it may cover story text.

## Seen
From reading `src/game/ui/WinMoment.ts`: the line is measured once per win and nothing hides it when the game is left. Not reproduced in a browser.

## Acceptance
- [ ] After Keep going, the toast covers no text of the next screen.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- A window resize while the toast is up is not measured again either.
- DO NOT change any wording.
