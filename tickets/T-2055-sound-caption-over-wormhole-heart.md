---
id: T-2055
title: The sound caption covers the wormhole heart in a small window with largest text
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
At 480x270 with the largest text and sound captions on, the sound caption at the top of the stage ("A soft click", "A warm, gentle chord") sits over the heart of the wormhole moment for as long as it shows. Seen while building T-2042: the story caption takes the lower part of the stage, so the heart has to sit near the top.

## Acceptance
- [ ] A test or before/after pictures at 480x270 with the largest text show the heart uncovered while a sound caption is showing.
- [ ] The sound caption stays readable and on screen.

- [ ] Where the centred caption does not reach the heart, it stays where it is today.
- [ ] The rule goes on shutdown, tested across two restarts.

## Notes / DO NOT

- Beside the Menu button (`askCaptionAside`) was measured and is too narrow: two of the three captions still cover the heart.
  So the scene moves the caption to one line at the bottom, left of the Privacy link, with its own style rule (as
  `TITLE_CAPTION_CSS` in `src/game/scenes/TitleScene.ts` does), only while the centred caption would reach the heart.
- Do not change `src/game/ui/SoundCaption.ts`: every scene shares it.
- The caption must not meet the story caption, Skip, Menu or the Privacy link, and stays right after a resize.
- The heart's size, place and timing stay as they are.
