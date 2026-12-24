---
id: T-1870
title: Keep going covers the last friend on the string at the largest text size
kind: bug
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1853, T-1841, T-1865, T-1868]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1853. In `ch12.game` at 640x360 and the largest text, the "Keep going" button that appears on the win is wider and taller than the Hint button it replaces. It and its focus ring cover the right part of the last bead and of Tachyon at the end of the string. The same before and after T-1853.

With Hint in the top-left corner (planned, T-1841; simulated with injected CSS), "Keep going" is also a few CSS px wider than Hint and its focus ring reaches the left end of the progress bar at 640x360 and 1024x768.

The game measures Hint and Menu, not "Keep going".

## Acceptance
- [ ] A test that fails without the change.
- [ ] Screenshots of the win at 640x360, 1024x768 and 1280x720 at the largest text: the last bead, Tachyon and the whole progress bar are clear of "Keep going" and its focus ring.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT hard-code the button size; measure it.
- DO NOT move or restyle the button (T-1841, T-1865).
