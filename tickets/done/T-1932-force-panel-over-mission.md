---
id: T-1932
title: The force panel leaves the mission and the Hint button clear in short windows at large text
kind: bug
status: dropped
chapter: all
parent: T-1930
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---

## Goal

Seen while building T-1930, in headless Chrome at Text size largest. All six ch09.force buttons are now in the window, but the room they need is taken from the words above.

- At 480x270 the panel covers the mission from its third line down. Before T-1930 the buttons already covered the mission from part way down its third line.
- At 400x270 the buttons take three rows, so the panel rises to y 52: the Hint button covers part of "1 Up", and the last word of the mission shows below the panel. Before T-1930 two buttons were outside the window at this size.

## Acceptance

- [ ] At 400x270, Text size largest, no force button is under the Hint or Menu button and all six are in the window.
- [ ] The mission can be read in full at 480x270, Text size largest, before or while playing.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
- DO NOT make a button smaller than 44px.

## Dropped

2026-12-24: dropped by the main session. At 480x270 with the largest text, the question above the buttons asks the same thing as the hidden mission lines. 400x270 is an extreme window size for a desktop game.
