---
id: T-1306
title: Save notice shows when storage reads or removes fail
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts, src/game/bootGuard.test.ts]
---
## Goal
warnOnSaveFailure only watches setItem. If getItem or removeItem fails first, safeStorage drops to memory and the player is never told. Make getItem and removeItem show the notice once and rethrow, like setItem. Failing tests first: a storage whose getItem (and removeItem) throws makes the wrapper show one role=status notice and rethrow; in bootGuard.test.ts a failing getItem gives guard.storage.getItem null plus one notice. Reuse the existing wording. Run code-reviewer.
