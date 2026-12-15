---
id: T-1147
title: Keyboard skip path fires exactly one skipped result
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1146]
files: [src/game/minigames/skipKeyboard.contract.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
Test-only (harness tweak allowed). The current contract clicks Skip with a synthetic click. Drive miss, focus Skip, a real Enter key press, and assert exactly one skipped result; held-Enter repeats must be swallowed (no second report). Acceptance: removing the repeat guard in a temp edit turns it red (show once, revert).
