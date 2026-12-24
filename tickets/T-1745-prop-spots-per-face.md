---
id: T-1745
title: Prop spots pattern per face, and a memory test for painted props
kind: code
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1741]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---
## Goal
three-disposal-reviewer (review of T-1741) found that the 'spots' pattern colours single vertices. Indexed geometry (sphere, torus, box, icosahedron) shares vertices between faces, so spots blend into smeared gradients instead of crisp flat-shaded spots.

1. For the 'spots' pattern only, convert the body geometry with `toNonIndexed()` before painting, dispose the original indexed geometry, and choose accent per triangle (all 3 vertices of a face get the same colour, hashed on face index).
2. Leave 'bands' and 'rim' as they are.

## Acceptance
- Fails first: a test asserts that for a 'spots' prop, the three vertices of every triangle share one colour, and at least one face is accent and one is base.
- A test builds a painted prop of each pattern, disposes it the way `ArtSlot` does (traverse and dispose geometry and material), and asserts every geometry was disposed (spy on `dispose` or count `dispose` events). Add a line to docs/TESTING.md only if a new test file is created (prefer extending propLooks.test.ts).
- Gate green.

## Notes / DO NOT
- Do not touch `ArtSlot.ts` or any shared or cached geometry. If geometry turns out to be shared, STOP.
- Keep colours clear of saturated red.
