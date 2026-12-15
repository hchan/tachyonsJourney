---
id: T-1200
title: dispatch.ts: reject duplicate and unreadable ticket paths
kind: fix
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/dispatch.ts, tools/ci/dispatch.test.ts]
---
## Goal
From the re-review of T-1193. checkFiles misses a path passed twice (first gets a worktree, second fails, batch half dispatched), reports a directory as not found, and passes an unreadable file. Reject duplicates, check each is a readable regular file, say not a file for a directory, all before any worktree is created. Test first.
