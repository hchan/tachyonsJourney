---
id: T-1207
title: memoryRenderer: fix double-dispose count, sprites, add tests
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/testing/memoryRenderer.ts, src/three/testing/memoryRenderer.test.ts]
---
## Goal
From the three-disposal review of T-1202. (1) The dispose listener is never removed, so render, dispose, render, dispose drives the count to -1: use once:true or remove it, for geometries, materials and textures. (2) The traversal skips objects with no geometry, so a Sprite material and map are never counted: count obj.material and its textures regardless. (3) Tests: dispose then re-render then dispose returns to 0; materials return to 0 on dispose; material arrays; shared texture disposed once; Sprite counted. Red first for 1 and 2.
