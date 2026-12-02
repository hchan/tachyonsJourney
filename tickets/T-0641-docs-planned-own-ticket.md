---
id: T-0641
title: docs-planned - in a builder worktree, treat the branch's own ticket as done
kind: ci
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts]
---

## Goal

Landing (`merge.ts --ticket`) sets the ticket to `done` inside the merge commit. Any doc line marked `(planned)` that names that ticket (`(planned) (T-0118)`) then fails `docs:planned` on master, so the landing check goes red and the ticket is reverted. This happened to T-0117 and T-0118. The builder's own gate passed, because there the ticket was still `ready`.

Fix in the checker: when the current branch is `t-NNNN` (`git rev-parse --abbrev-ref HEAD`), treat `T-NNNN` as `done` while checking, and print one line saying so. On any other branch (master, detached), unchanged. Keep the logic in a pure function (`statuses` + `assumeDone` id -> stale list) and test that; the git call stays in the CLI part. No package.json change.

Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): a doc saying "(planned) (T-0118)" is stale when T-0118 is assumed done, and fine otherwise.
- [ ] `corepack pnpm gate` exits 0 (tools/ci tests run through `node --test`).
