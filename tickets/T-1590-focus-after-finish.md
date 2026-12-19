---
id: T-1590
title: Focus never rests on a hidden button after win or skip
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/afterFinish.contract.test.ts]
---
## Goal
`syncHintButton` hides the Hint button and attempt panel after finishing, possibly while one of their buttons has focus. Add a contract check: after Skip (and after a win where the harness allows), `document.activeElement` is not a hidden element (display none, hidden attribute or inside one). If the check fails on current code, do NOT fix the code: report it, and file a `T-new-focus-after-finish-fix.md` follow-up in tickets/ naming the file and fix.
## Acceptance
- The new check exists and runs for every mini-game in the contract.
- The gate is green (if the check fails today, mark it `it.fails` with a comment pointing to the follow-up, and report).
