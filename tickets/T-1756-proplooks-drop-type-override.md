---
id: T-1756
title: propLooks drops the geometry type override
kind: task
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: [T-1750, T-1746]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---
## Goal
T-1750 made `ChapterStage.test.ts` shape-agnostic, so `buildPropLook` no longer needs to copy the geometry `type` name onto the flattened spots geometry (and the comment warning about serialising goes with it). Remove the override. If `propLooks.test.ts` checks `geometry.type` for spots props, make that check shape-agnostic too (position attribute present, face count as expected).

## Acceptance
- Fails first: a test asserts a spots prop's body geometry `type` is not a named shape (for example `BufferGeometry`), proving the override is gone.
- Gate green.
