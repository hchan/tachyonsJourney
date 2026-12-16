---
id: T-1425
title: EndingScene ignores a second press after a successful exit; list-load failure is tested
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
1. `onBack` and `onTry` in EndingScene have no "already done" guard (EndingChoiceScene has `done`). A quick double click calls `exitToTitle()` or `tryAnotherEnding()` twice before shutdown removes the DOM. After a successful press, ignore further presses. If `onTryAnother` returns false ("no other ending"), another press must still work: nobody gets stuck. Ignore extra clicks only; no new visible state.
2. Add a test for the found-endings list failing to load (`EndingsFoundList` `.catch` path): add a `list.fail` flag to the mock; both buttons still work, teardown does not throw, nothing is left in the UI root.
Fails first: (a) two clicks on tryButton with onTryAnother returning true give one call; same for the back button and onBack; with onTryAnother returning false two clicks give two calls. (b) the list-failure test goes red when the `.catch` is temporarily removed, then restore it.
Run three-disposal-reviewer afterwards (scene change).
