---
id: T-1099
title: Tighten set-piece Skip listener tests and Space keyup guard
kind: task
chapter: none
parent: T-1094
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts, src/game/scenes/setpieces/WormholeScene.test.ts]
---
## Goal
From the T-1094 review: (1) restart-twice tests must assert keydown and click addEventListener counts equal removeEventListener counts and that the same function is removed; (2) a Space held from the previous screen activates on keyup, so ignore a click or keyup on Skip until a fresh non-repeat keydown (remove the listener in teardown); (3) add tests for reduced-motion paths still focusing Skip. Acceptance: new tests fail on the old code; gate green.
