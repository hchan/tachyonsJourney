---
id: T-0192
title: Add ci:prune for merged worktrees
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/ci/prune.ts, tools/ci/prune.test.ts]
---
## Goal
There are about 90 worktrees. prune lists, and with --apply removes, worktrees whose branch is merged into master and that have no uncommitted changes. Never --force. Owner runs --apply. package.json wiring is T-0282. Dry run by default; --apply uses `git worktree remove` (never --force) and `git branch -d` (never -D). Lists unmerged worktrees separately with age.

## Acceptance
- [ ] A merged clean worktree is listed; an unmerged or dirty one is kept.
