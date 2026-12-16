---
id: T-1370
title: prune: bad --main exits 2 and --main --apply is refused
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/prune.ts, tools/ci/prune.test.ts]
---
## Goal
A failed git rev-list is ignored, so a bad --main reports every worktree unmerged and exits 0; "--main --apply" takes --apply as the branch name and turns on apply. Unknown branch, missing value and "--main --apply" each exit 2. Add a test for the --apply failure path (exit 1, "failed:" printed). Test repos under ~/.scratch.
