---
id: T-1151
title: Make the hint and skip contract stubs prove each check can fail
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/hintButton.contract.test.ts, src/game/minigames/skipKeyboard.contract.test.ts]
---
## Goal
Test-only, from the review of T-1146/T-1147. (1) NoRefocusStub makes Hint focus a no-op so the check fails earlier at 'Enter on Hint did not show the hint'; break only Close's refocus (wrap Close click to re-focus Close) and assert the violation contains 'Close did not refocus Hint'. (2) skipKeyboard only proves 'Skip not offered' can fail; add a stub whose Skip reports a result on every click and assert the clicks/results violation, and one for the held-key repeat check. Acceptance: each stub fails with its own specific message.
