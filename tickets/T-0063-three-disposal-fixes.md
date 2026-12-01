---
id: T-0063
title: Fix three-disposal-reviewer findings (ThreeHost, PlanetStage, FusionGame)
kind: task
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0020, T-0014]
files: [src/three/ThreeHost.ts, src/three/ThreeHost.test.ts, src/three/stages/PlanetStage.ts, src/game/minigames/fusion/FusionGame.ts]
---
## Goal
Major: add a test mounting PlanetStage through mountForScene, emitting shutdown and asserting disposal bookkeeping; fake renderer counts disposals. Minor: mountForScene twice must off the old hook; destroy() calls forceContextLoss and is called on game destroy; PlanetStage reduced-motion changeable at runtime (accumulate angle); FusionGame registers shutdown handler in init and handles DESTROY, off MINIGAME_FINISH_EVENT in teardown.

## Acceptance
- [ ] Gate green; new tests fail without the change.
