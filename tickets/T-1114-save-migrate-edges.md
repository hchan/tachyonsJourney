---
id: T-1114
title: Test: save migrate edge cases
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/saveMigrate.test.ts]
---
## Goal
New test file calling migrate() directly. Cases: null, array, string versions give null; float, NaN or string stepIndex gives 0; v0 with wrong field types; v0 ending field ignored; v1 and v2 chapter-12 save with an ending keeps a nonzero step; migrate does not mutate its input. Acceptance: changing v2 to restart at step 0 turns a test red. Test-only; pins current behaviour.
