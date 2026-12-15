---
id: T-1230
title: Contract: no second result after a mini-game is finished
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/finishOnce.contract.test.ts]
---
## Goal
For every mapped scene: after two misses, click Skip, then Skip again, Try again and another miss; assert no second result, no second minigame-finish event, and panel buttons and Hint hidden. Fails first: a stub whose Skip reports directly, bypassing the flow, must be caught.
Tests only; if a test goes red because of a code bug, stop and report, file no code fix. Do not edit the scene harness or any scene code.
