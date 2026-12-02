---
id: T-0632
title: A different procedural placeholder for each prop id
kind: feature
status: ready
chapter: all
parent: T-0043
priority: normal
size: M
model: sonnet
depends: []
files: [src/three/assets/propLooks.ts, src/three/assets/propLooks.test.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts]
---
## Goal
`ChapterStage.stand()` draws every prop as the same blue icosahedron. Add `propLooks.ts`, a table from prop id to a simple shape and colour. Examples: `acorn` is a brown sphere with a cap, `earth` a blue sphere, `cosmic-string` a thin torus. Unknown ids fall back to the current icosahedron.
## Acceptance
- [ ] Tests check the lookup and the fallback
- [ ] `renderer.info.memory` returns to its earlier value after the stage shuts down
- [ ] `three-disposal-reviewer` has been run on the change
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
Each slot takes over its geometry and materials. Do not cache them between scenes. Motion uses time, never per-frame steps.
