---
id: T-1837
title: Keep the spin "down" dot clear of the words at normal text size
kind: bug
status: ready
chapter: ch01
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1819]
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
Found while building T-1819, by screenshot, and it was there before that ticket.

In `ch01.spin` with Text size normal, at 1280x720 and 1024x768, the first lines under the mission start above the bottom of the ring. While the "down" dot is lit, white letters lie over the yellow dot and are hard to read. The move line and the arrow glyph still name the spin. T-1819 moved the ring aside for large and largest text only and left the normal layout alone.

## Acceptance
- [ ] At normal text, 1280x720 and 1024x768, no words lie over any of the four lit dots, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] Large and largest text look the same as after T-1819.
- [ ] Gate green.
