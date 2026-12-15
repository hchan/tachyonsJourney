---
id: T-1178
title: PreloadScene test: prove the listeners were registered first
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.test.ts]
---
## Goal
From the review of T-1175. After preload() and create() and before emitting shutdown, assert load.count('progress') === 1, load.count('loaderror') === 1 and the scene shutdown listener count > 0, so renaming or removing the registration fails the test. Prove with a temporary rename in a scratch copy, then restore.
