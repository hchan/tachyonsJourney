---
id: T-2043
title: The Big Bang keeps glowing until Tachyon appears
kind: feature
status: ready
chapter: ch01
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/scenes/setpieces/BigBangScene.flashRate.test.ts, src/game/scenes/setpieces/bigBangDelta.test.ts]
---

## Goal

After one flash and 60 small sparks, the screen is black with only "THE BIG BANG" from about 4 to 10 seconds, until
Tachyon tumbles in. Fill the scene with a hot, young universe that expands and cools:

- After the flash a warm, creamy glow fills the view and slowly cools through gold and rose to deep violet and navy.
- Soft clumps and sparks spread apart everywhere, not only from one point: space itself is stretching.
- Tachyon and the caption stay clear against it.

## Acceptance

- [ ] Same beats (`src/core/bigbangBeats.ts` is not edited), sounds, caption, Skip and Tachyon picture.
- [ ] Something soft and lit is on screen at all times between the flash and the closing fade.
- [ ] Still exactly one flash, no brighter than now. The glow only fades; no pulsing, no large saturated red.
- [ ] Reduced motion: a calm still glow whose colour may fade slowly; no spreading, no sparks, also when set mid-scene.
- [ ] High contrast: the caption keeps at least 4.5:1 against what is behind it, at every moment.
- [ ] Leaving the scene, twice in a row, leaves no textures, images, tweens, emitters or listeners (test).
- [ ] Before and after pictures at about 0.3, 2, 5, 8 and 11 s, at 1280x720, 640x360 and 480x270 with the largest text.
- [ ] Frame rate old and new measured in software drawing: aim for 60, at least about 45.

## Notes / DO NOT

- Existing assertions are not loosened. Bake still art once and move, scale or tint by time. No new image files.
