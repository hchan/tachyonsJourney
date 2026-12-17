---
id: T-1495
title: tests: boot error alert, camera centring, replay ending saved, zero-width scale fallback
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/bootGuard.test.ts, src/game/renderScale.test.ts, src/game/Director.test.ts]
---
## Goal
Test-only; do not edit any source (Director.ts is shared and stays untouched; only Director.test.ts is edited). Cover:
1. bootGuard.ts:47: an early 'error' event (before markStarted) shows the could-not-start alert once. Use the existing setup helper; fire `handlers.get('error')`.
2. renderScale.ts:74: after the scene starts, `cameras.main.centerOn` was last called with (640, 360).
3. Director.ts:340 (replayEnding): in the test "an ending found while replaying chapter 12 counts but leaves progress alone" also assert `loadSave(storage).endingsFound` equals ['phase-transition', 'no-end'] and `completedChapters` is unchanged.
4. renderScale.ts:60: with getBoundingClientRect width 0, displaySize.width 1280 and dpr 2, the camera zoom is 2.
Show each new assertion fails when its source line is removed (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the files with vitest, then the gate.
