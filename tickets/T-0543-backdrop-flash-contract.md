---
id: T-0543
title: Runtime flash and reduced-motion contract for every 3D backdrop
kind: task
status: ready
chapter: none
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/backdropFlash.contract.test.ts, docs/REDUCED-MOTION.md]
---
## Goal
For each id in `BACKDROP_IDS`, build the backdrop, call `userData.update(t)` 60 times a second for 10 seconds, and count how often each material's opacity changes direction. The count must be 3 or fewer per second. With reduced motion on, the opacity and rotation must not change. Dispose of everything afterwards.
## Acceptance
- [ ] Fails first: a made-up backdrop that flashes at 5 Hz fails.
- [ ] Every real backdrop passes.
- [ ] `three-disposal-reviewer` passes.
- [ ] `corepack pnpm gate` exits 0.
