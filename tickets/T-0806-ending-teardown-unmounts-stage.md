---
id: T-0806
title: EndingScene teardown unmounts its backdrop stage, with a restart test that mounts a real stage
kind: bug
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: [T-0803]
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.restart.test.ts]
---
## Goal
three-disposal-reviewer on T-0803: teardown() only clears `this.stage` and relies on the host unmounting on SHUTDOWN. But create() now calls teardown() for a restart without SHUTDOWN, so the first run's EndingBackdropStage stays mounted and rendering (and ignores reduced-motion changes) until the second mountBackdrop resolves, or longer if it is slow or fails. Keep the host and stage that mountBackdrop got, and in teardown() call `host.unmount(stage)` (idempotent; see src/three/ThreeHost.ts around line 246) before dropping the reference.
## Acceptance
- [ ] EndingScene.restart.test.ts mocks getThreeHost to resolve (a fake with mountForScene/unmount spies, or a real ThreeHost over src/three/testing/memoryRenderer.ts). Fails first: after create, wait for the mount, create again, the first stage is unmounted/disposed before the second mount resolves.
- [ ] After shutdown the second stage is disposed and, if using the memory renderer, geometries and textures are back to baseline.
- [ ] EndingScene.test.ts and EndingScene.memory.test.ts still pass; `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit EndingScene.test.ts or ThreeHost.ts. Use vi.waitFor, not fixed sleeps. Main session runs three-disposal-reviewer after.
