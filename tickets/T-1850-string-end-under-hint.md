---
id: T-1850
title: The string game's last bead stays clear of the Hint button at large text
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1821, T-1832]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
In `ch12.game` at the largest text, the Hint button covers the right end of the string and its last bead, the one that wins the game. Seen in the T-1821 screenshots at 1280x720 and at 640x360 (200% zoom). The player should be able to see the bead they are heading for.

## Acceptance
- [ ] Screenshots at largest text, 1280x720, 1024x768 and 640x360 (device scale 2): the whole string and the last bead are clear of the Hint and Menu buttons.
- [ ] 1280x720 and 1024x768 at normal text look the same as before.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- Measure the buttons; do not hard-code their size.
- DO NOT move the Hint or Menu button (shared by every game), and DO NOT let the string jump during play.
