---
id: T-1117
title: Test: ending choices graph integrity
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/endingChoicesGraph.test.ts]
---
## Goal
New test file. Option ids unique and prefixed fate.<question>.; pick round-trips each option outcome and unknown id gives default; every ending reachable in at most 2 questions; no question outcome points at itself; fateOptionFor unknown ending is undefined; labels unique per question. Acceptance: swapping two options' outcomes turns it red.
