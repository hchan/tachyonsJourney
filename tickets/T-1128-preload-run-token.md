---
id: T-1128
title: PreloadScene: run token so a stale font promise cannot start the next scene
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts]
---
## Goal
create() starts loadFonts().then(...) that checks only this.scene.isActive(). After a quick shutdown and restart the old promise sees the new run active and scene.start fires twice. Keep a runId bumped in create and in the SHUTDOWN handler; the .then bails if its captured id is stale. Acceptance: create, shutdown, create, resolve both font promises: scene.start called exactly once; a shutdown with no restart starts nothing. Fails first.
