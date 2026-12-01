---
id: T-0309
title: Title backdrop memory test through the real scene; teardown on DESTROY
kind: test
status: ready
chapter: none
parent: T-0300
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.memory.test.ts, src/three/PlanetStage.memory.test.ts]
---
## Goal
Disposal review of T-0285 and T-0300. The memory test drives only the stage and host, never TitleScene's real create, shutdown and restart path. TitleScene also tears down only on SHUTDOWN, not on DESTROY.

## Acceptance
- [ ] A new TitleScene memory test uses the same fake renderer accounting. It runs create, shutdown, create, shutdown and asserts renderer.info.memory is back at baseline. A second case restarts while getThreeHost is still pending and asserts no stage is created. Move the fake into a shared helper only if both tests can import it without a new shared file; otherwise duplicate it.
- [ ] TitleScene also registers teardown on DESTROY, and teardown unregisters both listeners.
- [ ] Add a comment in the fake renderer naming the real WebGLRenderer behaviour it mimics, and what it does not model.
- [ ] three-disposal-reviewer clean. gate green.
