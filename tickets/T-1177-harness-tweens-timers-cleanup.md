---
id: T-1177
title: Tidy the timer and tween leak checks in the mini-game harness
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
From the review of T-1173. (1) The fired flag is never set; delete it and the !t.fired terms, or set it when a test drives the clock. Prefer deleting. (2) killTweensOf(target) only records the target; mark matching tween entries removed (config.targets includes the target) so a game that cleans up via killTweensOf is not reported. (3) The TimerLeakStub positive test uses arrayContaining and the stub's own shutdown listener probably also trips the listener check; assert exactly the timer and tween messages (use once in the stub or filter the listener message). Keep all real games green.
