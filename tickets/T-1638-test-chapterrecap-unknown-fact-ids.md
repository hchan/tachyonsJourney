---
id: T-1638
title: Test chapterRecap with fact ids the chapter does not have
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/chapterRecap.test.ts]
---
## Goal
In `src/core/chapterRecap.ts` a facts step that lists an id missing from `chapter.facts` is skipped (the `byId.has` guard). If every listed id is missing, the recap falls back to all of `chapter.facts`. No test covers either path. Pin both so a data typo cannot crash the result screen.

## Acceptance
- Tests: (a) `factIds: ['a','zz','b']` gives items [a, b]; (b) `factIds: ['zz']` with facts [a, b] gives [a, b].
- Fails first: locally remove the `byId.has` guard, show (a) throws, then restore it. Do not commit the removal. Only `chapterRecap.test.ts` changes. Gate green.
