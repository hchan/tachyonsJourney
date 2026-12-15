---
id: T-1315
title: Contract: teardown in the middle of play for every mini-game
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1314]
files: [src/game/minigames/midPlayTeardown.contract.test.ts]
---
## Goal
Planner: shutdown is only tested after Skip. For every scene in MINIGAME_SCENES send one game key and one pointer press, advance timers partway, shut down, check nothing is left (keys, pointers, window listeners, scene events, DOM, timers, tweens). Use a small input table per game if a generic driver is weak. Failing test first: a stub that starts a timer on its first key press and never removes it. Do not edit sceneHarness.ts.
