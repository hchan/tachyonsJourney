---
id: T-1311
title: Tighten the T-1306 save-notice tests
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1308]
files: [src/game/bootGuard.test.ts, src/game/ui/SaveWarning.test.ts, src/game/ui/SaveWarning.ts]
---
## Goal
Code-reviewer on T-1306: (1) bootGuard.test.ts around line 45: the second getItem never reaches the wrapper because safeStorage drops to memory, so the test does not prove the dedupe; reword the name and comment or drop the second call. (2) SaveWarning.test.ts around line 129: add a case where only removeItem fails on a fresh wrapper and mounts the notice. (3) Reflow the long doc-comment line near SaveWarning.ts:54. No behaviour change.
(4) Code-reviewer on T-1307: in bootGuard.test.ts give the fake game a true once (delete before calling), then add a second create() after the expected one to prove onTitleCreated runs fn once; add the "Title already active at READY" case for onTitleCreated. Optional (dev only): warn in main.ts when the Title is not found at READY (add src/main.ts to files if done).
