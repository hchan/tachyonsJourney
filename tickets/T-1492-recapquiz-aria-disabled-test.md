---
id: T-1492
title: RecapQuizPanel: test aria-disabled on answers and the finished screen
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/RecapQuizPanel.test.ts]
---
## Goal
Cover src/game/ui/RecapQuizPanel.ts:149 and :140 (aria-disabled after an answer / on the next question) and :128-129 (card and choices hidden at the end, including the empty-quiz note with fewer than two finished chapters). Same assertions as the TagQuizPanel ticket T-1491, using this file's fixtures.
Test-only: do not edit the source. Reuse the file's existing fake DOM. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
