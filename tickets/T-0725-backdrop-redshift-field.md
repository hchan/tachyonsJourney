---
id: T-0725
title: Backdrop 'redshift-field' (farther galaxies smaller, dimmer, redder)
kind: feature
status: ready
chapter: ch10
parent: none
priority: low
size: S
model: sonnet
depends: [T-0724]
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts]
---
## Goal
A depth cue for a future ch10 or the Redshift Ruler (T-0087). Galaxy billboards shift toward red with depth, and they also shrink and dim, so colour is never the only cue. The look is static, with no flashes.
## Acceptance
- [ ] A pure test asserts that tint, size and alpha change steadily with depth. Build-and-free plus the flash contract pass.
- [ ] three-disposal-reviewer passes.
