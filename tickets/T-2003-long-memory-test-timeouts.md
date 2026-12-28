---
id: T-2003
title: Give the two long memory tests a longer time limit
kind: test
status: ready
chapter: all
priority: high
size: S
model: haiku
depends: []
files: [src/three/ThreeHost.test.ts, src/game/scenes/StoryScene.memory.test.ts]
---

## Goal

Two tests do a lot of real work and pass the default 5 second limit when the laptop is busy (load about 50 on 2026-12-27). The landing check then went red on master with no code fault, which froze merging:

- `src/three/ThreeHost.test.ts`: "disposes the stage on scene shutdown and leaks nothing over 50 enter/exit cycles"
- `src/game/scenes/StoryScene.memory.test.ts`: "returns to baseline over create, poststep, shutdown twice for every chapter"

Give these two tests, and only these two, a 30 second limit (the last argument of `it`), with a short comment saying why.

## Acceptance

- [ ] Both tests have a 30 second limit; the cycle count, the chapter list and every assertion are unchanged.
- [ ] The global `testTimeout` is unchanged.
- [ ] Both files pass.
