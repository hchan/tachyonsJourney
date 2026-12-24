---
id: T-1760
title: StringStage, a 3D string between Tachyon and Tera
kind: feature
status: ready
chapter: ch12-you-found-me
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1759]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts, src/three/stages/StringStage.memory.test.ts, src/three/stages/allStages.contract.test.ts, src/three/stages/allStages.flashRate.test.ts]
---
## Goal
A new `ThreeStage` subclass, not mounted anywhere yet (T-1761 does that). It shows a glowing string between two `CastOrb`s, `tachyon` on the left and `tera` on the right, a small rider bead at `progress`, and the `wormhole` backdrop from `buildBackdrop`.

- `setState({ progress, tugs, msSinceTug, reachedCount })` and `setReducedMotion(on)`.
- The string shape and glow come from `src/core/stringResonance.ts` (T-1759).
- Write into the existing position attribute and set `needsUpdate`; never build geometry per frame.
- Follow `ChapterStage` for the clock, the capped step and the orb hand-over.
- Ownership: `own()` each `CastOrb` once and add its `mesh` to the scene. Never own or adopt an orb mesh, geometry or material: the sphere is shared and counted.
- Backdrop: `adopt(collectGltfResources({ scene: backdrop }))`, called once and on the backdrop only, never on `this.scene` (that would include the shared sphere).
- Line and bead: `own()` each geometry and material.
- Tugs: when `msSinceTug` goes back to 0 while an earlier tug is still fading, the string must not snap flat in one step. Smooth the envelope inside the stage, by time and not per frame.
- `displacement` runs from -1 to 1, so the stage picks the world height.
- `glowLevel` does not limit how often tugs repeat, so the stage must keep brightness changes within `MAX_FADE_HZ` even when the player tugs very fast.
- Place the 3D string high and far back, so it is not mistaken for the 2D string the player steers.
- Reduced motion: flat, still string; a tug shows as a steady brighter colour.
- Brightness only fades, at or under `MAX_FADE_HZ`.

## Acceptance
- Fails first: the source scan in `allStages.contract.test.ts` fails until `StringStage` is in the factory list. Add it there and in `allStages.flashRate.test.ts`.
- Memory test: mount, render, shut down, five times in a row; `info.memory` and the material count return to baseline each time.
- The shape at a given time is the same whatever the frame size.
- Shared sphere test: keep one extra `CastOrb` alive, dispose the stage, then assert the shared geometry got no `dispose` event and `sharedCastGeometryRefs() === 1`. Memory counts alone miss a wrongly adopted sphere.
- Tug tests: a second tug during the fade causes no one-step jump in shape, and tugs repeated every 50 ms keep brightness within `MAX_FADE_HZ`.
- Gate green, including build. three-disposal-reviewer runs after landing.
