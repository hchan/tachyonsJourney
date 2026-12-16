---
id: T-1406
title: Backdrop update ignores a non-finite elapsed time, and the long-pause test disposes in finally
kind: fix
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/three/stages/backdrops.ts, src/three/stages/backdrops.test.ts, src/three/stages/allStages.contract.test.ts]
---
## Goal
Found by the three-disposal-reviewer on T-1400 and T-1401.

1. The backdrop `update` closure in `backdrops.ts` is now stateful. One `NaN` elapsed value turns `last`, `webAngle` and `ringAngles` into `NaN` for the rest of that backdrop's life. Add `if (!Number.isFinite(elapsedSeconds)) return;` at the top of the closure. Test (fails first): feed `NaN`, then a normal value, and assert the rotation stays finite.
2. In `allStages.contract.test.ts` the "long pause" test calls `stage.dispose()` only on the success path. Wrap it in `try/finally`, and find the rock by name instead of `children[1]!.children[0]`.

No behaviour change otherwise. Reduced motion and the 3 per second flash limit stay as they are.
