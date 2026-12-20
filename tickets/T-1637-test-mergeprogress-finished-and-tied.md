---
id: T-1637
title: Test mergeProgress when both saves are finished or tied
kind: task
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/core/save.test.ts]
---
## Goal
When both tabs' saves carry an ending, `mergeProgress` in `src/core/save.ts` (about lines 207-212) falls through to comparing chapter and step. When positions tie and endings differ, `mine` wins. Neither case has a test. Pin both as the code behaves today, so a later change cannot silently swap a player's ending.

## Acceptance
- Add tests: (a) disk ending E1 at chapter 3 against mine ending E2 at chapter 2 gives E1, in either argument order; (b) same chapter and step with different endings gives mine's ending.
- Fails first: locally flip the `x.ending !== null` comparison, show the tests go red, then restore it. Do not commit the flip. Only `save.test.ts` changes. Gate green.
