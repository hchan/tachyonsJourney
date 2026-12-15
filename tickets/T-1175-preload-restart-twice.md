---
id: T-1175
title: PreloadScene: restart twice without double loader listeners
kind: test
chapter: none
status: ready
priority: medium
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.test.ts]
---
## Goal
PreloadScene registers load.on(PROGRESS) and load.on(FILE_LOAD_ERROR) and removes them in SHUTDOWN handlers. Add a test: preload, create and shutdown twice, then loader and scene-event listener counts are 0. Prove it can fail by temporarily removing the off call, then restore.
