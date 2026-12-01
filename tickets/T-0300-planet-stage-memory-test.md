---
id: T-0300
title: Title backdrop returns GPU memory to baseline on exit
kind: test
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/three/PlanetStage.memory.test.ts]
---
## Goal
three-disposal-reviewer (2026-11-30): CLAUDE.md requires a test that leaving a scene brings `renderer.info.memory` back to baseline. Only ThreeHost has one. Mount PlanetStage through ThreeHost with the same fake or headless approach ThreeHost.test.ts uses, unmount, and assert geometries and textures equal the baseline. New file only.

## Acceptance
- [ ] Test fails if PlanetStage.dispose skips a geometry (check by hand, say so).
- [ ] `corepack pnpm gate` exits 0.
