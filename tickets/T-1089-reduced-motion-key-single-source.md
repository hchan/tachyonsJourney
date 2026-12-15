---
id: T-1089
title: Single source for the reducedMotion registry key, drop dead stubs
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1084]
files: [src/game/reducedMotionRead.ts, src/game/reducedMotionRead.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/EndingScene.test.ts, src/game/scenes/EndingScene.restart.test.ts]
---
## Goal
From the T-1084 review. (1) reducedMotionRead.ts holds a fourth copy of the 'reducedMotion' key (others: shell.ts:15, TitleScene.ts:26, BigBangScene.ts:24). Export the constant from the helper (it has no imports) and make TitleScene and BigBangScene use it. Do not touch shell.ts (importing it pulls PauseMenu and CHAPTERS); note the shell.ts copy as a follow-up if wanted. (2) Remove the dead vi.stubGlobal('matchMedia') calls in EndingScene.test.ts (~289, 333) and EndingScene.restart.test.ts (~127, 167): the helper reads window.matchMedia and tests run in node. (3) Add a reducedMotionRead test where the registry get returns null and expect the OS value. Acceptance: gate green.
