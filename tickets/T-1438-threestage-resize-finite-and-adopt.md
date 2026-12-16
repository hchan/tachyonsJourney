---
id: T-1438
title: ThreeStage rejects non-finite resize; adopt edge cases are tested
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/three/ThreeStage.ts, src/three/ThreeStage.test.ts]
---
## Goal
`resize(Infinity, Infinity)` sets the camera aspect to NaN and `resize(100, Infinity)` sets it to 0. Require `Number.isFinite` on both sizes (ignore the call otherwise). Add unit tests for `adopt`: adopting the same resource twice frees it once; `adopt` after `dispose()` frees the resource at once and `ownedCount` stays 0.
Fails first: after `resize(Infinity, Infinity)` the aspect is still the earlier value.
Run three-disposal-reviewer afterwards (src/three change).
