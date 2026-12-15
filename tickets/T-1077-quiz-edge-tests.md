---
id: T-1077
title: tagQuiz and recapQuiz: edge-case tests
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/tagQuiz.test.ts, src/core/recapQuiz.test.ts]
---
## Goal
Add tests: question limit of 0 or less; exactly 3 unlocked facts; no fact asked twice; chapters with no facts not counted; only 2 chapters gives exactly 2 choices. Pin current behaviour; report any real bug as a follow-up.
