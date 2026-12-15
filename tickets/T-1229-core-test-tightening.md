---
id: T-1229
title: Tighten progression and skipOffered tests (review findings)
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/progressionInvariants.test.ts, src/core/progression.test.ts, src/core/contracts.test.ts]
---
## Goal
Tests only; if one goes red because of a code bug, stop and report, file no code fix.
- Unknown-id invariant: assert the exact resume chapter (first unfinished) and step 0, not just "not chapter 1 step 1".
- progression.test.ts: unknown chapter id with every chapter completed (falls back to last chapter step 0, like save.ts); empty registry.
- Drop or replace the "same seed same run" test (it cannot fail) with a fixed snapshot.
- Add a randomised case with unknown ids and gaps in completedChapters.
- contracts.test.ts: skipOffered with 0.5, 1, -0, -Infinity.
