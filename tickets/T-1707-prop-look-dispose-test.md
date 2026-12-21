---
id: T-1707
title: Dispose-count test for every prop look, including capped looks
kind: task
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: []
files: [src/three/assets/propLooks.test.ts]
---
## Goal
The three-disposal-reviewer on T-1697 found no leak, but no test builds a capped look (`black-hole`, `acorn`: a Group with a body mesh and a cap mesh) and checks that everything it creates is freed. Add a test parametrised over every key of `PROP_LOOKS`. For each, build the look and collect its resources the way `ArtSlot` does (`collectGltfResources({ scene: obj })` from `GltfAssets.ts`). Assert that the number of geometries and of materials collected equals the number of meshes in the subtree, with at least 2 for capped looks. Then dispose them and assert each geometry and material fired its `dispose` event once. Use the same approach as `ChapterStage.test.ts` around line 245 for backdrops.

## Acceptance
- [ ] Fails first: temporarily skip collecting the cap (for example, collect only `obj.children[0]`) and see the capped cases fail; then restore.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- Test only; do not change `propLooks.ts`, `ArtSlot.ts` or `GltfAssets.ts`.
