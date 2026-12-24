---
id: T-1853
title: The string game's progress bar stays clear of the Menu button at large text
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1850, T-1844]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
In `ch12.game` at the largest text, the Menu button covers the right end of the progress bar at the top of the screen: the last 12 CSS px at 1280x720 and the last 16 at 1024x768. Seen in the T-1850 screenshots, and the same before T-1850. The player should see the whole bar.

Also: T-1841 will move Hint to the top-left corner in small windows. This game sets the right end of the string from Hint's left edge (around line 661), so the string would collapse. Measure Hint and Menu wherever they are, and keep the words below both.

## Acceptance
- [ ] A test that fails first: with Hint on the left, the string keeps a sensible length.
- [ ] Screenshots at largest text, 1280x720 and 1024x768: the whole progress bar is clear of the Menu button.
- [ ] 1280x720 and 1024x768 at normal text look the same as before.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- Measure the button; do not hard-code its size.
- DO NOT move the Menu button (shared by every game).
