---
id: T-1838
title: The platform games give their words more room in a small window
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1823]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
T-1823 moved the words of `ch03.game` and `ch08.game` off the ledges. In a 640x360 window (1280x720 at 200% zoom) at the largest text, the free space is too small: the text box is about 84 px tall in `ch03.game` and 137 px in `ch08.game`. It scrolls, and only part of the live message is in view. The ledge line is below it. At 1280x720 and 1024x768 both lines are in view.

## Acceptance
- [ ] At 640x360 and the largest text, the live message and the ledge line can both be seen without scrolling, or the ticket records why they cannot.
- [ ] No words over a ledge, the flag or the player. Menu, Hint, Jump and the Privacy link stay clear.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT move the ledges or change speeds, jump height or difficulty, and do not change any wording.
