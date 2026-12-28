---
id: T-2061
title: The screaming Tachyon is cut into the wrong frames
kind: bug
status: ready
chapter: ch01
parent: T-1933
priority: high
size: S
model: sonnet
depends: []
files: [src/game/assets.ts, src/game/assets.test.ts, src/core/bigbangBeats.ts, src/core/bigbangBeats.test.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---

## Goal

In the Big Bang scene the screaming Tachyon shows as yellow and black pieces, not a face.
`public/assets/img/spritemap/tachyonScreaming.png` is 2400x800 and holds four faces side by side (600x800 each), but
`src/game/assets.ts` loads it as 12 frames of 400x400, so each frame is a slice of a face. This was so before T-2043
(captures of the older build at 11 s show the same pieces); the new glow behind makes it easier to see.

## Acceptance

- [ ] Every frame shown is one whole face, checked in captures at 11, 12 and 13 s.
- [ ] The face keeps its shape: a 600x800 frame is not squeezed into a square.
- [ ] Frame count in `bigbangBeats` matches the sheet; a test compares the frame size and count with the PNG's size.
- [ ] The caption's dark shade no longer dims Tachyon (draw it behind him, or fade it before he arrives), and the caption
      still has at least 4.5:1 contrast wherever he passes behind it, in normal and reduced motion.
- [ ] Changing faces is flash-safe: `SCREAM_FRAME_MS` (100 ms, so 10 changes a second) is slowed so that no large area
      flips between light and dark more than 3 times a second, with a test. Reduced motion holds one face.
- [ ] Before and after pictures at 1280x720, 640x360 and 1280x720 at device scale 2, opened and judged by the builder.

## Notes / DO NOT

- Do not edit the picture.
- The face has two eyes, unlike the one-eyed Tachyon of the style bible. It is the owner's picture: leave it.
