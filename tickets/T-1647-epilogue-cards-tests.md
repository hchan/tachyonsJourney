---
id: T-1647
title: More epilogueCards cases for the found list
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/epilogueCards.test.ts]
---
## Goal
Cover a found list with duplicates, a list holding only the current ending, an unknown current with a found list, and fresh card objects per call (mutating one does not change ENDINGS).

## Acceptance
- New tests pass with no source change. Only the test file changes. Run whole-folder vitest src/story. Gate green.
