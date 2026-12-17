---
id: T-1486
title: colourpick: test the too-yellow hint and roundGap clamping
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/colourpick.test.ts]
---
## Goal
Cover src/core/colourpick.ts. (1) Line 123: a picked candidate at 600 nm gets a hint containing 'yellow' and 'star' (existing tests only cover blue and null). (2) Line 44: roundGap(-1) equals roundGap(0), roundGap(1.7) equals roundGap(1), roundGap(9) equals roundGap(2), for both difficulties. Do not change NaN behaviour (owner question).
Test-only: do not edit the source. Show each new test fails when the behaviour is broken (mutate, run, restore). Run the file with vitest, then the gate.
