---
id: T-2044
title: Molly has round ears and a friendly furry face
kind: feature
status: ready
chapter: ch08
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [src/three/cast/castLooks.ts, src/three/cast/castLooks.test.ts, src/three/cast/castMaterial.ts, src/three/cast/castMaterial.test.ts, src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts, src/game/minigames/castGlyph.ts, src/game/minigames/castGlyph.test.ts, docs/story/CAST.md]
---

## Goal

Molly is a small furry mammal, but on screen she is a plain brown ball. The style bible asks for a friendly, rounded animal
face. Give her two round ears with lighter insides, a pale muzzle, a small dark nose and a soft lighter tummy, in the 3D
story scenes and in the matching 2D glyph (the platform game and the string game).

## Acceptance

- [ ] In 3D and 2D she reads as the same small mammal, at story size and at the 2D sizes the games use.
- [ ] The other seven cast members are unchanged, pixel for pixel in 2D and with the same shader result in 3D.
- [ ] Her ears move, scale, speak and dim with her body and stay inside the ChapterStage framing.
- [ ] Ear geometry and material are shared and counted, or disposed with her; a test shows memory returns to the start.
- [ ] The glyph's first shape is still a filled circle of radius exactly r and it still draws no lines. She keeps her acorn.
- [ ] Hit areas and physics are unchanged. Existing assertions are not loosened.
- [ ] The Molly row in `docs/story/CAST.md` describes the new look.
- [ ] Before and after pictures: ch08 story steps 0 and 4, `ch08.game`, `ch12.game`, at 1280x720 and 640x360, normal and
  high contrast.

## Notes / DO NOT

- No teeth, no whisker lines, no photoreal fur. No new image files. If a file not listed must change, stop and report.
