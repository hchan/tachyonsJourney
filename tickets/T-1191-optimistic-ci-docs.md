---
id: T-1191
title: OPTIMISTIC-CI.md: match the scripts and test the exit codes
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/OPTIMISTIC-CI.md, tools/ci/process-docs.test.ts]
---
## Goal
The exit-code list (about line 38) omits 6. Flow step 2 describes one check per merge but land.ts merges with --no-check, checks once and bisects. About line 76 says the red-main bisect helper is not built but land.ts does it. The script table lacks land, merge, dispatch and prune. Fix, and make the test require every merge.ts exit code of 2 or more to appear in the doc (red first).

Also: merge.ts now has exit 10 (T-1188: check killed by a signal or a failed checkout; merge kept, nothing reverted) and land.ts has CI_MAX_REVERTS (T-1189, default 3, writes frozen after the limit). Document both.
