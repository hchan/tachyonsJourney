---
id: T-0311
title: prune.ts never removes a fresh or unmerged worktree
kind: ci
status: ready
chapter: none
parent: T-0192
size: S
model: sonnet
depends: []
files: [tools/ci/prune.ts, tools/ci/prune.test.ts]
---
## Goal
Code review: `--apply` would remove a builder's worktree that was dispatched a moment ago. Its branch tip is master, so it can be reached from master and counts as "merged". Today the dry run lists t-0271 this way.

## Acceptance
- [ ] A worktree counts as merged only when its branch tip is a non-first parent of a merge on master's first-parent line (`git rev-list --first-parent --merges --parents master`). Branches with no commits of their own are kept.
- [ ] Locked worktrees are kept. A failed `git status` counts as dirty, so the worktree is kept.
- [ ] The CLI entry check uses `import.meta.main`, as risk.ts does.
- [ ] Tests delete GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE from the env and pass `-c commit.gpgsign=false`. A new test covers a freshly added worktree with no commits.
- [ ] gate green.
