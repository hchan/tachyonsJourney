---
id: T-0192
title: Add ci:prune for merged worktrees
kind: ci
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/ci/prune.ts, tools/ci/ci.test.ts, package.json]
---
## Goal
There are about 90 worktrees. prune lists, and with --apply removes, worktrees whose branch is merged into master and that have no uncommitted changes. Never --force. Owner runs --apply. package.json is shared: one agent.

## Acceptance
- [ ] A merged clean worktree is listed; an unmerged or dirty one is kept.
