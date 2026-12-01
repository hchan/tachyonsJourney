---
id: T-0133
title: GLB loader review fixes (all scenes, skeleton, non-circular test, memory baseline)
kind: task
status: review
chapter: none
parent: T-0120
size: M
model: sonnet
depends: [T-0120]
files: [src/three/assets/GltfAssets.ts, src/three/assets/GltfAssets.test.ts, src/three/ThreeStage.ts]
---
## Goal
Fix the three-disposal-reviewer findings on T-0120.
1. `collectGltfResources` must traverse every root in `gltf.scenes` as well as `gltf.scene` (add `scenes?` to `GltfLike`), deduped by the Set.
2. The leak test must not use the function under test to build its live set: track independently (traverse the scene in the test, or wrap `BufferGeometry.prototype.dispose` and `Texture.prototype.dispose` and count creations). Add cases with `normalMap`, a material array and a second scene.
3. Add a test through `ThreeHost` with the fake renderer (see `ThreeHost.test.ts` near the `info.memory` assertion): load a glTF, dispose the stage, assert geometries and textures return to baseline.
4. Collect `SkinnedMesh.skeleton` (dispose frees `boneTexture`). Close `texture.source.data.close?.()` for ImageBitmap on dispose.
5. Return `null` early if the stage is disposed after the loader import resolves; dispose any partial result if `loadAsync` rejects. Dedupe in `ThreeStage.adopt()` so `ownedCount` is not inflated.
6. Comment that the material scan covers direct PBR texture slots only (no arrays/uniforms).

## Acceptance
- [ ] New tests fail before the change (multi-scene leak at least).
- [ ] `corepack pnpm gate` exit 0.
