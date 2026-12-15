---
id: T-1307
title: Fix the dev ?minigame= jump that never fires
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1306]
files: [src/game/bootGuard.ts, src/game/bootGuard.test.ts, src/main.ts]
---
## Goal
src/main.ts calls game.scene.getScene(Title) before READY, which returns null, so the jump does nothing. Extract a helper onTitleCreated(game, key, fn) that waits for READY and the Title create; use it in markStartedAfterTitle and the jump. Failing test first: with a fake game whose getScene is null until READY, fn runs once after READY and Title create. Run code-reviewer.
