---
id: T-0977
title: Boot guard markStarted hook may never fire (scene looked up before READY)
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-0976]
files: [src/main.ts, src/game/bootGuard.ts, src/game/bootGuard.test.ts]
---
## Goal
Code review of T-0976 found that `src/main.ts` ~43 calls `game.scene.getScene(SceneKey.Title)` straight after `new Phaser.Game(...)` to hook `guard.markStarted()`. The SceneManager registers scenes only on the game READY event, so `getScene` returns null and the `?.` turns the hook into a silent no-op. Confirm this (read node_modules/phaser SceneManager boot), then wire it after READY the way T-0976's prefetch helper does, and cover the wiring with a test (fake game: getScene null until READY).
If the guard's module is not `src/game/bootGuard.ts`, fix the files list to the real module and its test before editing, and say so in the report.
## Acceptance
- [ ] A test with a fake game proves markStarted runs after READY plus Title create (fails first).
- [ ] `corepack pnpm gate` exits 0.
