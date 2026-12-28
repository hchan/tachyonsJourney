---
id: T-2042
title: The wormhole looks like a glowing tunnel with a soft heart
kind: feature
status: ready
chapter: ch12
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts, src/game/scenes/setpieces/setpieces.shutdown.test.ts, src/game/scenes/setpieces/reducedMotion.contract.test.ts]
---

## Goal

The wormhole is the end of the love story, but it is 14 thin open arcs on near-black with a flat pink heart, and the rings
run through the caption. Make it look as finished as the rest of the game (`docs/art/STYLE-BIBLE.md`).

- A tunnel with depth: soft glowing bands that brighten toward the viewer, a gentle light at the far end, stars drifting past.
- A rounded heart with soft shading (warm light from the upper left) and a gentle glow around it.
- The caption stays easy to read: the art fades out or dims behind it.

## Acceptance

- [ ] Same timing, sounds, caption words, Skip, focus and Menu behaviour; existing assertions are not loosened.
- [ ] Reduced motion shows one calm, still, finished-looking frame, also when the setting is turned on mid-scene.
- [ ] High contrast: caption at least 4.5:1 and heart at least 3:1 against what is behind them.
- [ ] No strobing: brightness changes slowly, no large saturated red, no more flashes than now.
- [ ] Leaving the scene, twice in a row, leaves no textures, images, tweens or listeners (test).
- [ ] Before and after pictures over time (about 1 s, 3 s, 5 s, 8 s) at 1280x720, 640x360 and 480x270 with the largest text.
- [ ] Frame rate old and new measured in software drawing: aim for 60, at least about 45.

## Notes / DO NOT

- Bake still art once and move or scale the pictures by time. Do not redraw large Graphics each frame or stack several
  full-screen see-through pictures. No new image files, no 3D changes.
