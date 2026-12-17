---
id: T-1487
title: attemptPanel: test the Close button in the hint-only view
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.test.ts]
---
## Goal
Cover src/game/minigames/attemptPanel.ts:149 (close.hidden = !asked || finished). update(0,false,true) shows the panel and the Close button; update(1,false) and update(0,true,true) hide Close. First check whether the existing 'asked before any miss' test (l.40) already asserts Close; if it does, report instead of duplicating.
Test-only: do not edit the source. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
