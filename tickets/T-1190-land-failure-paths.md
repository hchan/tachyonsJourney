---
id: T-1190
title: land.ts: test the failure paths before any merge
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/land.test.ts]
---
## Goal
Untested today: usage and not-on-master (exit 2), lock busy (exit 5), missing worktree, detached worktree, id from the ticket file when the branch has none, frozen master (merge.ts exit 9), check=skipped. Each new test must fail when the matching branch of land.ts is removed by hand; say which you tried.
