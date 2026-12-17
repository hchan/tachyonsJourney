---
id: T-1488
title: stringPath: test the progress and offset clamps
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/stringPath.test.ts]
---
## Goal
Cover src/core/stringPath.ts. Line 76-79: stepString({progress:0.99,offset:0},0,10000).progress is exactly 1. Line 71: steering 1 for 2000 ms gives offset exactly 1, steering -1 gives exactly -1.
Test-only: do not edit the source. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
