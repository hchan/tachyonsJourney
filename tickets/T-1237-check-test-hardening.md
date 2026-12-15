---
id: T-1237
title: Harden check.test.ts repos and finishOnce hint-button assertion
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/check.test.ts, src/game/minigames/finishOnce.contract.test.ts]
---
## Goal
From the review.
- check.test.ts: create throwaway repos under ~/.scratch/tj-check-tests (os.homedir), not the repo's .scratch; run git with -c commit.gpgsign=false -c core.hooksPath=/dev/null (or equivalent config in the fresh repo) so a global git config cannot break it. Clean up after.
- finishOnce.contract.test.ts: assert the Hint button exists before finishing, then that it is hidden or gone afterwards, so a renamed marker fails loudly.
Tests only.
