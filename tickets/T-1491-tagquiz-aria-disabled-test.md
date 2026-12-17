---
id: T-1491
title: TagQuizPanel: test aria-disabled on answers and the finished screen
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/TagQuizPanel.test.ts]
---
## Goal
Cover src/game/ui/TagQuizPanel.ts:137 and :129 (aria-disabled true after an answer, false on the next fact) and :121-122 (card and choices hidden when the quiz ends). Answer a fact: all tag buttons aria-disabled 'true'. Press Next: 'false'. Finish: the choices group style.display is 'none'.
Test-only: do not edit the source. Reuse the file's existing fake DOM. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
