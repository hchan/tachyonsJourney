---
id: T-1885
title: The string game's second tug has no highlight under reduced motion
kind: bug
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-1868]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
Found while building T-1868. Under reduced motion a tug does not shake the string; `draw()` lights it instead, but only while `this.opening` is true. The second tug ends the opening in the same call, so it is never lit: the second tug shows as text and sound only.

## Acceptance
- [ ] A test that fails without the change: under reduced motion the string is lit after the second tug, and no longer lit once the glide starts.
- [ ] A skipped opening lights nothing.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT add a flash or a tween under reduced motion.
