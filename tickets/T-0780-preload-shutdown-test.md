---
id: T-0780
title: PreloadScene shutdown test for progress listener, error tracker and bar
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.test.ts]
---
## Goal
`preload()` adds PROGRESS and FILE_LOAD_ERROR listeners and a bar. No test emits shutdown on the scene.
## Acceptance
- [ ] After `preload()` and a shutdown emit, `load.off` is called for both events and `bar.destroy` has run.
- [ ] Mutation check: remove the PROGRESS `off` and the test goes red.
## Notes / DO NOT
Test only. If PreloadScene really leaks, stop and file `T-new-*`.
