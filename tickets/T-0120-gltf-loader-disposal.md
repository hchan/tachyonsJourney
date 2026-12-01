---
id: T-0120
title: Lazy GLB loader for ThreeStage with disposal tracking
kind: feature
status: review
chapter: none
parent: T-0043
size: M
model: sonnet
depends: []
files: [src/three/assets/GltfAssets.ts, src/three/assets/GltfAssets.test.ts, src/three/ThreeStage.ts]
---
## Goal
Art arrives as .glb (see docs/art/GPU-ART.md). Stages need a safe way to load them. Add `src/three/assets/GltfAssets.ts`: `loadGltf(stage, url)` that dynamically imports `GLTFLoader` from `three/examples/jsm/loaders/GLTFLoader.js` (so the main chunk does not grow), collects every geometry, material and each texture slot on those materials into a Set (shared textures freed once), and hands them to a new `ThreeStage.adopt()` that registers them with the stage's existing `own()` tracking so stage dispose frees them. If the stage is disposed while a load is in flight, free the result at once. Read `.claude/rules/three-render.md` and `docs/THREE-BRIDGE.md` first. No new dependency; no meshopt/KTX2 here.

## Acceptance
- [ ] Test in Node: `GLTFLoader.parse` on a tiny in-memory glTF (data-URI buffer, 2 meshes, 1 material, 1 DataTexture-style texture); reuse the fake renderer bookkeeping idea from `ThreeHost.test.ts`; after stage dispose the geometry/material/texture dispose events have all fired, 50 load/dispose cycles leave the counts at baseline, and disposing mid-load frees the result. Fails without the tracking.
- [ ] `three-disposal-reviewer` has no findings.
- [ ] `corepack pnpm gate` exit 0.

## Notes / DO NOT
- Only `ThreeHost` creates or disposes the renderer.
- Do not add a model file; this ticket is the loader only.
