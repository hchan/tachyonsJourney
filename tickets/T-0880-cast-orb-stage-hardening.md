---
id: T-0880
title: ChapterStage cast orbs - clear on dispose, test a model loading over an orb
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-0860]
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/assets/ArtSlot.test.ts]
---
## Goal
Follow-ups from the T-0860 disposal review (no leak today). (1) Clear `orbs` when the stage disposes, or have `update` skip disposed orbs, so nothing poses a freed orb. (2) Add a test where a catalogued model (fake GltfSource plus a catalog entry) loads over a CastOrb placeholder, then `stage.dispose()`, and assert `sharedCastGeometryRefs()` is 0 and the orb material was disposed once.
## Acceptance
- [ ] Tests fail first: `update` after `dispose` touches no orb; the model-over-orb test passes only with the hand-over disposer.
- [ ] `corepack pnpm gate` exits 0. (Main session runs three-disposal-reviewer.)
## Notes / DO NOT
Do not edit `src/three/cast/*`, ArtSlot.ts or ThreeHost. Early disposal of a hidden orb on model load is out of scope.
