---
id: T-1868
title: The string game's second tug line is replaced before it can be read
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1844, T-1851]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1844. In `ch12.game` the second tug ends the opening, and the first memory bead sits at the start of the string, so its message replaces `TUG_LINES[1]` ("You tug again, and the answer comes back at once! Now follow the string.") on the next frame.

Measured in headless Chrome with reduced motion on: the line stayed in the live region for 6 to 54 ms (1280x720 at normal and largest text, 1024x768 at normal text). Players cannot read it. Whether a screen reader still speaks it was not checked.

## Acceptance
- [ ] A test that fails without the change: after the second tug the line stays in the message long enough to be read, then the first bead's message follows.
- [ ] Every bead is still announced, in order, and the game still wins.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT add a second `aria-live` region.
