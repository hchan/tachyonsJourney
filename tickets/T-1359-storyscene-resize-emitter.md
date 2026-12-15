---
id: T-1359
title: StoryScene resize listener removed with a real Scale emitter
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.test.ts]
---
## Goal
T-1353 skips the resize listener when scale.on is missing and no test shows the real listener is removed on shutdown. Add a test with a real EventEmitter as scale: after create the listener count is 1, after shutdown 0, and after restart twice still 1. No production change unless the test finds a bug; then report a T-new-* fix.
