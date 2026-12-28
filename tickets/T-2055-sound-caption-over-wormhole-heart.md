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
- [ ] The request is taken back on shutdown, tested across two restarts.

## Notes / DO NOT

- `askCaptionAside(when)` in `src/game/ui/SoundCaption.ts` already moves the caption beside the Menu button for games whose
  picture a centred line would cover. Ask for it from the wormhole scene, only while the heart would be covered.
- Do not change `SoundCaption.ts`: every scene shares it. If the place beside Menu still covers the heart, or meets Skip or
  the story caption, stop and report with pictures and measurements.
- The heart's size, place and timing stay as they are.
