---
id: T-0789
title: ci:land never reverts for a stale (planned) line, scans only the batch's ids, survives scan errors
kind: ci
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-0772]
files: [tools/ci/land.ts, tools/ci/land.test.ts, tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts, docs/OPTIMISTIC-CI.md]
---
## Goal
Code review of T-0772 (d0e5478) found:
1. Major: on full-risk batches `checkCommand()` uses `gate`, which already runs `docs:planned`. A stale "(planned) T-NNNN" line then makes the check red, and bisect reverts the merge that set T-NNNN to done, which is the outcome OPTIMISTIC-CI.md says cannot happen. Make the check land.ts bisects never include docs:planned (for example run the gate's steps without `docs:planned` via an env/argument land.ts controls, without editing package.json), so only the post-check scan reports stale lines.
2. The scan reports every stale line in the tree. Filter it to the ids this batch landed, so an unrelated stale line on master does not fail every later batch (print the others as a warning).
3. `staleInRoot` throwing (unreadable or dangling .md) kills land.ts after merges with a stack trace. Catch it, print `docs-planned: scan error: <message>`, exit 1.
4. `docs-planned.ts --root` with no value or followed by a flag: exit 2 with a usage line.
## Acceptance
- [ ] land.test.ts (fails first): with risk forced to full and a stale line for the landed ticket, nothing is reverted, the stale line is printed, exit 1.
- [ ] land.test.ts: a stale line for a ticket not in the batch is a warning only; exit 0 and last-green written.
- [ ] land.test.ts: a red check that reverts a ticket, then a green recheck, does not report that ticket's line.
- [ ] land.test.ts: scan error path exits 1 with the message, no stack trace.
- [ ] docs-planned.test.ts: `--root` missing value exits 2.
- [ ] OPTIMISTIC-CI.md says last-green stays put after a stale-only exit until the next green batch. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit package.json. Keep `docs:planned` in `gate` for builders.
