---
id: T-0544
title: Cosmic-web backdrop for dark matter
kind: feature
status: ready
chapter: none
parent: T-0466
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, docs/THREE-BRIDGE.md]
---
## Goal
Add `cosmic-web` to `BACKDROP_IDS`: faint threads and knots, built in code. It uses `fadeLevel` and textures of 512 px or less, moves with time, and stays still under reduced motion. It has no saturated red.
## Acceptance
- [ ] Fails first: a new test expects `cosmic-web` to have more than one child. The existing free-all and disposal tests cover it.
- [ ] `three-disposal-reviewer` passes.
- [ ] `corepack pnpm gate` exits 0.
