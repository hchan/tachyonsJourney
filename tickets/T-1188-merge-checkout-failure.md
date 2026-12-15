---
id: T-1188
title: merge.ts: check the checkout after a red check
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/merge.ts, tools/ci/ci.test.ts]
---
## Goal
After a red check merge.ts runs git checkout -q --detach pre (about line 286) without looking at the result. If the check left a changed tracked file the checkout fails quietly, the was-master-red check runs on the merge itself, master freezes and the bad merge stays (exit 9). Force the checkout and clean up as land.ts does; stop on any checkout failure; a check killed by a signal is an error, not a red to revert. Test first: a CI_CHECK_CMD that edits a tracked file the merge changed and fails only at the merge must return 7 and revert (today 9 and frozen).
