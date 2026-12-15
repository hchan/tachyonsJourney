---
id: T-1196
title: land.ts: validate CI_MAX_REVERTS and always freeze a red master
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/land.ts, tools/ci/land.test.ts]
---
## Goal
From the review of T-1189. (1) CI_MAX_REVERTS of empty, 0 or non-numeric makes the bisect loop never run (about lines 38 and 327), leaving every bad merge on master with only exit 1. Fall back to 3 or exit 2 on a non-positive-integer value. (2) When the first round fails as not-reproducible, error or a conflicted revert, revertedAt is empty and frozen is never written (about lines 327-349). Write frozen whenever the code is non-zero after the loop. (3) Log a warning when a later round reverts a merge whose recheck failed after an earlier revert (a dependent good merge). Test first for each.
