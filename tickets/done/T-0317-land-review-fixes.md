---
id: T-0317
title: Fix land.ts and merge.ts code-review findings
kind: ci
status: done
chapter: none
parent: T-0279
size: M
model: sonnet
depends: []
files: [tools/ci/land.ts, tools/ci/land.test.ts, tools/ci/merge.ts, tools/ci/merge-ticket.test.ts, tickets/done/T-0317-land-review-fixes.md]
---
## Goal
Fix the eight code-reviewer findings on `land.ts` / `merge.ts` (T-0279).

## Acceptance
- [ ] Bisect checks the last merge; a green last merge reports "not reproducible" and reverts nothing.
- [ ] `merge.ts` nextId counts ids ever added under `tickets/` in any history, so a reverted renumbered id is not reused.
- [ ] `land.ts` revert uses `-c merge.conflictStyle=merge`.
- [ ] The CHANGELOG conflict filter drops only the newest `(T-NNNN)` line inside the conflict region.
- [ ] `git worktree add` failure in the bisect is reported and fails.
- [ ] `land.ts` writes `.git/ci/last-green` on green and `frozen` on base-red, like `merge.ts`.
- [ ] `land.ts` holds `.git/ci/merge.lock` for the whole batch; its `merge.ts` children skip the lock (no deadlock).
- [ ] `merge.ts` confirms "already merged" with `git merge-base --is-ancestor`, else reports a failed merge.
- [ ] Tests in `land.test.ts` and `merge-ticket.test.ts` fail without these changes.

## Notes / DO NOT
- Tests use temp repos under `~/.scratch/`; never run `land.ts` against the real repo.
