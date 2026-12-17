---
id: T-1489
title: fossilLayers: test the correct and wrong placement messages
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/fossilLayers.test.ts]
---
## Goal
Cover src/core/fossilLayers.ts:112-114. A correct judgePlacement (e.g. 'trilobite','trex','below') gives a message starting 'Yes!'; a wrong one starts 'Not quite'. The existing test only checks the wrong message is non-empty, so swapped messages pass today.
Test-only: do not edit the source. Show each new test fails when the behaviour is broken (mutate, run, restore from a copy in ~/.scratch). If a mutation changes nothing observable, say so and drop that assertion. Run the file with vitest, then the gate.
