---
id: T-1416
title: QA matrix: New game stops at the start-over confirm because a save already exists
kind: ci
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/matrix.ts, tools/qa/suites/matrix.test.ts]
---
## Goal
The suites share one Chrome profile (tools/qa/chrome.ts), so when matrix runs after play a save exists; New game then opens the 'start over?' confirm (src/game/scenes/TitleScene.ts about 580-598) and matrix never clicks Yes, so every size reports 'New game did not reach a story screen'. Make matrix start each size from a known state: either clear the save first or, when the confirm appears, click its Yes button. Read the Title code for the confirm's real label; do not hand-type it if an export exists. Fails first: a unit test for the new helper (pure logic, no Chrome) that fails against the old click-once behaviour.
