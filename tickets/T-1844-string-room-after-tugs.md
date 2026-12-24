---
id: T-1844
title: The string game gives back the Skip button's room after the opening tugs
kind: bug
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1820]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1820. In `ch12.game` the string and Tachyon's downward limit both keep clear of `blockTop`, the highest the text block has reached in this view. That height is set during the opening tugs, when the block still holds the Skip button. After the tugs the button is hidden, but the room is not given back.

With Down held after the tugs, the ball stopped 50 to 75 px above the block at normal text (1280x720 and 1024x768) and 60 px above it at largest text (1280x720). At largest text the ball then moves only a little below the string.

## Acceptance
- [ ] A test that fails without the change: after the opening, with Down held, Tachyon reaches the top of the block as it is then drawn.
- [ ] Screenshots at normal and largest text, 1280x720, before and after the tugs.
- [ ] Gate green.

## Notes / DO NOT
- The string is placed from the same value. Moving it when the tugs end would be a visible jump, so decide whether only Tachyon's limit changes.
- DO NOT make the string or the ball bob as the message changes length.
