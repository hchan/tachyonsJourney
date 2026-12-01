---
id: T-0165
title: GLB reader and budget validator (rescopes T-0113)
kind: ci
status: draft
chapter: none
parent: T-0043
size: M
model: sonnet
depends: []
files: [tools/ci/glb-read.ts, tools/ci/glb-fixtures.ts, tools/ci/glb-budget.ts, tools/ci/glb-budget.test.ts]
---
## Goal
Node-only, no new dependency. parseGlb, countTriangles (mode 4 count/3; 5 and 6 count-2), imageSize (PNG/JPEG/WebP), readFloats (decode EXT_meshopt_compression with three's meshopt_decoder). validateGlb(rel, buf, tier hero|prop|crowd): single scene; no external uri; triangles 15k/5k/1k; textures <=1024 (hero) or 512; no NaN/Inf; sane bounding box. validateTotals: 1.5 MB per chapter, 6 MB total. Fixtures built in memory with makeGlb. OWNER DECISION: these budgets differ from GPU-ART s4 and T-0113 (5k hero/2k prop); owner confirms. Replace T-0113's scope with this.

## Acceptance
- [ ] 12-tri prop passes; 5001 tris as prop, 2048px hero texture, uri, two scenes, NaN, 50-unit model each fail naming the number.
- [ ] Non-GLB exits 2; real repo with no models passes.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
