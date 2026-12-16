---
id: T-1379
title: prune --apply: refuse unless HEAD is the main branch
kind: code
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: [T-1370]
files: [tools/ci/prune.ts, tools/ci/prune.test.ts]
---
## Goal
With --apply --main X while HEAD is not X, git branch -d fails after the worktree is removed. Refuse --apply with exit 2 unless HEAD is the main branch, before removing anything. Include git stderr in the rev-list error message instead of naming the branch wrongly. Fix the removes-nothing test to use a fresh merged clean worktree and assert it and its branch survive.
