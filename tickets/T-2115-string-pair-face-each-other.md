---
id: T-2115
title: Tachyon and Tera face each other across the chapter 12 string
kind: art
status: ready
chapter: ch12
parent: T-1933
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts]
---

## Goal

In the chapter 12 string game the big Tachyon (left) and Tera (right) seem to look away from each other. Both orbs face
straight along +z, but they sit at x = -6 and +6, y = 4, 16 units from the camera, so the camera sees each face pushed
to the outer upper edge of its ball. Turn each orb so its face looks at the camera, and then a little towards the other.

## Acceptance

- [ ] Each face reads as looking towards the other: Tachyon's eye is right of the middle of its ball on screen, Tera's
      eyes left of the middle of hers, both near the middle in height. A failing test comes first (it can project the
      face direction through the camera).
- [ ] The whole face stays visible, eyes and smile, also while bobbing and blinking.
- [ ] It holds wherever `placePair()` puts them: normal and largest text, 1280x720, 640x360, 480x270.
- [ ] Position, size, string, bead and glow are unchanged. No new geometry, material or per-frame allocation.
- [ ] Before and after pictures at 1280x720, and after pictures at 480x270 and with the largest text.

## Notes / DO NOT

- Work out the turn from where the orb is, not from fixed angles, and set it in `placePair()`.
- Do not edit `CastOrb.ts` or `castMaterial.ts`: other stages share them. If the shading turns with the ball so that the
  light looks wrong, stop and report.
- The jagged outline in our headless pictures is software drawing without antialiasing (`ThreeHost.ts`), not a fault.
