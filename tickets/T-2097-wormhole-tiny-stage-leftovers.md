---
id: T-2097
title: Overlaps left in very small wormhole stages
kind: bug
status: ready
chapter: ch12
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2094]
files: [src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
Seen while measuring T-2094 in headless Chrome. T-2094 did not cause any of these.
- Largest text: the story words are taller than the stage. At 320x180 they start 62 px above it, so the first line is cut
  off, and they lie over the heart and partly under Skip and Menu. At 400x225 Skip and Menu also cover the ends of the first line.
- Largest text, 280x158: the sound caption still covers the heart, Skip, Menu and the story words. A line at the bottom
  would need 11 px letters. At 300x169 it fits with 12 px.
- Normal text, 320x180: the centred sound caption overlaps Skip by 1 px (caption left 56.2, Skip right 57.2).

## Acceptance
- [ ] Pictures at 320x180 and 280x158: every story word can be read, and the sound caption covers none of Skip, Menu,
      the story words or the heart.
- [ ] A test for the caption at its smallest letters, 12 px (300x169 with the largest text).

## Notes / DO NOT
- `src/game/ui/SoundCaption.ts` is shared by every scene.
