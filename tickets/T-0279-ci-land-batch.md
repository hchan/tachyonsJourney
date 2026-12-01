---
id: T-0279
title: ci land batch with automatic bisect and revert
kind: ci
status: draft
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0278, T-0190]
files: [tools/ci/land.ts, tools/ci/land.test.ts]
---
## Goal
Process plan (Opus, 2026-11-30). `node tools/ci/land.ts t0255 t0068 ...` resolves each worktree slug to its branch and ticket, warns on changed files outside the ticket's `files:`, merges each with `merge.ts --ticket T-NNNN --no-check`, then runs one check. On red it bisects across the batch's merge commits (detached checkouts in a scratch worktree, never the main checkout's files) and reverts only the first bad merge, then re-checks. One output line per ticket plus `check=N`. Replaces ~/.scratch/landmany.sh. Scratch output under ~/.scratch/ci/.

## Acceptance
- [ ] Temp-repo test: a batch of 3 where #2 breaks the check reverts only #2 and ends green.
- [ ] Temp-repo test: an all-green batch makes exactly one merge commit per ticket.
- [ ] `corepack pnpm gate` exits 0.
