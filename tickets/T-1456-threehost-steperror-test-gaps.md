---
id: T-1456
title: ThreeHost step-error tests cover real disposal, shutdown after drop and remount
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/three/ThreeHost.stepError.test.ts]
---
## Goal
From the T-1454 disposal review. Extend `ThreeHost.stepError.test.ts` (tests only, do not edit ThreeHost.ts):
1. A stage owning real geometry through `own()` that throws in `update`: `renderer.info.memory` returns to its baseline after the drop.
2. `mountForScene` then the scene `shutdown` after the drop: the stage is disposed once, no error.
3. After a drop, a new stage can be mounted and is rendered.
4. A stage whose `dispose` throws during the drop: stage cleared, canvas hidden, no throw out of the step.
Fails first: each case fails if the matching guard in `onStep` or `unmount` is removed.
