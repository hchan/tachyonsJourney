---
id: T-0860
title: ChapterStage draws cast members as CastOrbs with their looks
kind: feature
status: ready
chapter: none
priority: high
size: S
model: sonnet
depends: [T-0817]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/assets/ArtSlot.ts, src/three/assets/ArtSlot.test.ts]
---
## Goal
The cast looks (`src/three/cast/castLooks.ts`, Ingrid's amber included) never reach the screen. `ChapterStage.ts` (cast loop, around line 76-79) builds every cast id with the generic `stand(t, 0.5, 0xffcc88)`. `CastOrb` is used nowhere outside `src/three/cast/`. Make the cast placeholder a `CastOrb` when the id is a known `CastId` (fall back to `stand` otherwise), and pose each orb from `update` with loop time and `reducedMotion` (`orb.update(timeMs, reducedMotion)`), not per-frame increments.
Disposal hazard: `ArtSlot` adopts the placeholder's resources through `collectGltfResources`, which would dispose the ref-counted shared cast geometry behind `CastOrb`'s back. Give `ArtSlotOptions` a way to hand over a disposer instead (for example an optional `placeholderDispose` / `ownsResources` flag), so the orb is freed only by `orb.dispose()`, exactly once.
## Acceptance
- [ ] Tests (fail first): a chapter with `cast: ['ingrid']` gets a mesh named `cast-ingrid` with a ShaderMaterial; an unknown cast id still gets the stand-in; after `stage.dispose()` `sharedCastGeometryRefs()` is 0 and the orb material is disposed once; `update` moves the orb by time, and less under reduced motion.
- [ ] Existing memory test (`StoryScene.memory.test.ts`) still returns to baseline for every chapter.
- [ ] `corepack pnpm gate` exits 0. (Main session runs three-disposal-reviewer.)
## Notes / DO NOT
Do not edit `src/three/cast/*` (only import from it), Director.ts, story data or ThreeHost. No new renderer, no new listeners.
