---
id: T-0172
title: Art catalog, ArtSlot with procedural fallback, meshopt decoder
kind: feature
status: ready
chapter: none
parent: T-0043
size: M
model: sonnet
depends: [T-0171]
files: [src/three/assets/artCatalog.ts, src/three/assets/ArtSlot.ts, src/three/assets/ArtSlot.test.ts, src/three/assets/GltfAssets.ts, src/three/assets/GltfAssets.test.ts]
---
## Goal
ArtSlot builds a procedural placeholder at once then loadGltf; success fades the model in (placeholder hidden but stage-owned); missing entry, failure or 8 s timeout keeps the placeholder with one console.warn. Add the meshopt decoder to defaultSource (compressed models currently fail to load). Catalog empty until art is approved: game ships with zero AI assets.

## Acceptance
- [ ] Missing id and rejecting source keep the placeholder; four memory cases (loaded, failed, late after shutdown, empty catalog) return renderer.info.memory to baseline.
- [ ] three-disposal-reviewer clean.

## Audit note (2026-12-01)
Now depends on T-0171 (still open, so it will not be listed by tickets:ready until that lands). The `files:` list was checked and already includes `src/three/assets/GltfAssets.test.ts`.
