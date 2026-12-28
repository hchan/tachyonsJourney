---
id: T-2094
title: The sound caption covers Skip, Menu and words in very small wormhole stages with largest text
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts]
---
## Goal
With the largest text and a stage under about 227px tall (measured at 320x180, 384x216, 400x225 and a 340x270 window),
the story caption leaves no room for a line at the bottom, so T-2055 leaves the sound caption centred at the top. There,
"A soft swell as the wormhole glows" takes two lines and covers Skip, Menu and the story caption, and at 320x180,
400x225 and 340x270 the heart too.

## Acceptance
- [ ] Pictures at those sizes with the longest caption showing: it covers none of Skip, Menu, the story words or the heart.
- [ ] Larger windows look as they do today.

## Notes / DO NOT

- At 400x225 the bottom line misses fitting by 0.2px (4px edge).
- At 320x180 the story caption is already taller than the stage allows; measure before choosing a fix.
