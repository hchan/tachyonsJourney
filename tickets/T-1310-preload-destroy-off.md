---
id: T-1310
title: PreloadScene removes its DESTROY listener on shutdown
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1309]
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts]
---
## Goal
Three-disposal-reviewer on T-1309: the events.once(DESTROY) listener stays registered after SHUTDOWN, so each restart of the scene adds one more (two restarts leave three). Keep the handler in a const, off() it in the SHUTDOWN handler, register once per create(). Failing test first: after create, shutdown, create, shutdown, events.count(destroy) is 0; add DESTROY to the Phaser mock in the restart-twice test. Keep the T-1309 behaviour (destroy-only bumps runId). Run three-disposal-reviewer.
