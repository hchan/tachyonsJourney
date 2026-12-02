---
id: T-0724
title: Backdrop 'lensing' (bent-light arcs) and use it for ch09
kind: feature
status: ready
chapter: ch09
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/story/chapters/ch09-smartest-man.ts]
---
## Goal
Add `'lensing'` to `BACKDROP_IDS`. The look is a soft glowing cluster with 3-5 thin arc meshes around it, and textures no larger than 512 px. Its fade stays within `MAX_FADE_HZ`, and it holds still under reduced motion. Set `ch09.art.backdrop = 'lensing'`. Change only the art field.
## Acceptance
- [ ] The existing `it.each` build-and-free covers the new id. The flash contract passes. Memory returns to baseline.
- [ ] three-disposal-reviewer passes. `corepack pnpm gate` exits 0.
## Notes / DO NOT
ch09-ch12-art.test.ts may pin ch09's art. If it does, stop and report.
