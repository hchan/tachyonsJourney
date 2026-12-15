---
id: T-1361
title: StoryScene resize test uses a context-matching emitter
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
Code review of T-1359 found the test uses node:events EventEmitter, which ignores the context argument that Phaser eventemitter3 matches on off(). (1) Build the emitter from Phaser EventEmitter (vi.importActual of phaser/src/events/EventEmitter.js) or a small context-matching fake like makeScene has, so stopResize with a wrong or missing context leaks and the test fails. (2) Emit resize once and assert the veil setSize is called with the scene as this. (3) Add a pass calling create() twice with no shutdown between, in star fallback each time, and assert listenerCount(resize) is 1. (4) Use a static import if node:events stays. Test-only; report any production bug as T-new-*.
