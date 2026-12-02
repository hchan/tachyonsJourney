---
id: T-0772
title: ci:land runs docs-planned after the batch and reports stale (planned) lines without reverting
kind: ci
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [tools/ci/land.ts, tools/ci/land.test.ts, tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts, docs/OPTIMISTIC-CI.md]
---
## Goal
`check:post-merge` does not include `docs:planned` (only `gate` does), so a batch can land "green" while `docs/` says "(planned) T-NNNN" for a ticket the batch just set to done. After the main check, land.ts runs `docs-planned.ts` once against the landed tree. Stale lines are printed as `docs-planned: <file>:<line> (planned) but T-NNNN is done`. The batch exits 1 and `last-green` is not written. Nothing is reverted: the stale line can come from a different ticket than the one marked done, so a bisect would blame the wrong one.
## Acceptance
- [ ] land.test.ts (fails first): the fixture has `docs/x.md` containing "(planned) T-0002" and `tickets/T-0002-*.md`. Landing t-0002 with a green `CI_CHECK_CMD` exits 1, prints the stale line, reverts nothing and writes no `last-green`.
- [ ] land.test.ts: a fixture with no `docs/` folder still lands green (no crash).
- [ ] docs-planned.ts takes `--root <dir>` (default: its repo root, as now) and treats a missing `docs/` or `tickets/` as nothing stale. docs-planned.test.ts covers both.
- [ ] OPTIMISTIC-CI.md describes the new step. `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Do not edit package.json or `check:post-merge`. Do not make docs-planned part of the bisected check.
- Do not touch docs/TESTING.md (T-0761 has it).
