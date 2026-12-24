---
id: T-1741
title: Draw prop accent colour and pattern in the prop material
kind: art
status: ready
chapter: all
parent: T-1729
priority: low
size: S
model: sonnet
depends: [T-1729]
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts]
---
## Goal
T-1729 added `accent` and `pattern` ('bands' | 'spots' | 'rim') data to every prop look, but `buildPropLook` does not draw them: the MeshStandardMaterial has no slot. Render them (for example a small generated DataTexture or vertex colours, disposed with the material) without a custom shader.

## Acceptance
- [ ] Use vertex colours on the existing geometry (`vertexColors: true`), not a texture, so no new GPU resource needs disposing. 'bands' are horizontal stripes of accent, 'spots' are scattered accent vertices, and 'rim' is accent on the outer or top edge.
- [ ] Fails first: a test that the built geometry has a `color` attribute containing the accent colour for each pattern, and that `renderer.info`-style dispose counts are unchanged.
- [ ] Keep the colours clear of large saturated red (accessibility rule).
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- If the geometry is shared between props (cached), STOP: per-prop vertex colours would need a clone, and the disposal rules for that must be decided first.
