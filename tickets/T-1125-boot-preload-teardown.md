---
id: T-1125
title: Test: BootScene and PreloadScene teardown and restart
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/BootScene.test.ts, src/game/scenes/PreloadScene.test.ts, src/game/scenes/PreloadScene.ts]
---
## Goal
Create each scene twice without shutdown, then shut down once; assert zero leftover listeners, DOM nodes (progress or loading) and load events. If a leak shows, fix it in PreloadScene.ts in the same ticket. Acceptance: listener counts are 0 after shutdown.
