---
id: T-1493
title: FeedbackPanel: test the confusing button gets aria-disabled after one press
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/FeedbackPanel.test.ts]
---
## Goal
Cover src/game/ui/FeedbackPanel.ts:112. Before any click the 'This was confusing' button has no aria-disabled attribute; after one click it is 'true'.
Test-only: do not edit the source. Reuse the file's existing fake DOM. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
