---
id: T-1309
title: PreloadScene bumps runId on DESTROY so a late font load is ignored
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/PreloadScene.ts, src/game/scenes/PreloadScene.test.ts]
---
## Goal
Systems.destroy emits DESTROY but not SHUTDOWN, so a font load finishing after game destroy calls this.scene.isActive() on a torn-down plugin and may reach the fatal message. First confirm it with a failing test: create, emit destroy only, resolve the fonts; nothing starts and nothing throws. Then also bump runId on DESTROY. If the test already passes, report that and change nothing. Run three-disposal-reviewer.
