---
id: T-1232
title: Contract: nothing is reported after a mid-game shutdown
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/lateResult.contract.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
Miss once, shut down, then h.update(10000) and send Enter and Space; h.results stays empty. Fails first: a stub calling win() from a never-removed game.events listener is caught. If update() does not run pending timers, stop and report.
Tests only; if a test goes red because of a code bug, stop and report, file no code fix. Do not edit the scene harness or any scene code.
