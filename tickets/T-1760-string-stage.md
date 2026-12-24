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
- `CastOrb` shares a counted sphere geometry: hand each orb to `own()` once, and do not also list its mesh for `adopt()`.
- Place the 3D string high and far back, so it is not mistaken for the 2D string the player steers.
- Reduced motion: flat, still string; a tug shows as a steady brighter colour.
- Brightness only fades, at or under `MAX_FADE_HZ`.

## Acceptance
- Fails first: the source scan in `allStages.contract.test.ts` fails until `StringStage` is in the factory list. Add it there and in `allStages.flashRate.test.ts`.
- Memory test: mount, render, shut down, five times in a row; `info.memory` and the material count return to baseline each time.
- The shape at a given time is the same whatever the frame size.
- Gate green, including build. three-disposal-reviewer runs after landing.
