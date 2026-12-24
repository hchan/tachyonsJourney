---
id: T-1741
title: Draw prop accent colour and pattern in the prop material
kind: art
status: draft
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
- [ ] Each pattern visibly uses the accent colour; dispose-count tests still pass.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.
