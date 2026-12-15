---
id: T-1367
title: spinPair: actions in the wrong phase change nothing
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/spinPair.test.ts]
---
## Goal
Add tests: answerSpin while playing or after a win returns ok with state unchanged, advanceRound outside roundWon changes nothing, beginInput outside playing changes nothing; each returns the same state object (toBe) and expectedAnswer is null outside the input phase. Test only; report any bug as T-new-*.
