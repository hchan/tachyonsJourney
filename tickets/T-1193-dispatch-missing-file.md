---
id: T-1193
title: dispatch.ts: a missing ticket file is a clean error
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
ci:dispatch missing.md crashes with a stack trace and tickets earlier in the same run stay set up. Check every path first, print one line and exit non-zero before creating any worktree. Test first.
