---
id: T-0344
title: "CI tests: one private log folder per test file (the real land.test flake)"
kind: bug
status: done
chapter: none
parent: T-0338
size: S
model: sonnet
depends: []
files: [tools/ci/merge-ticket.test.ts, tools/ci/land.test.ts, tickets/done/T-0344-ci-test-log-dirs.md]
---
## Goal
The cause of the `land.test.ts` flake behind T-0335, T-0336 and T-0338: both `merge-ticket.test.ts` and `land.test.ts` set `CI_LOG_DIR` to the same `~/.scratch/ci-test-logs`. `merge-ticket.test.ts:72` deletes that whole folder in its after-hook. `node --test` runs the files in parallel, so the delete can remove a bisect worktree that land.ts is using. Seen as `git worktree add .../ci-test-logs/land-bisect-XXXX failed: not a git repository`, and earlier as `checkout <sha> failed`. It made a landing wrongly revert T-0329.
- Give each test file its own folder from `mkdtempSync(join(scratch, 'ci-test-logs-'))`, and remove only that folder in its own after-hook.
- grep the other `tools/ci/*.test.ts` files for any that delete a shared `~/.scratch` subfolder they do not own; fix those only if they are in this ticket's files, otherwise list them as follow-ups.

## Acceptance
- [ ] Neither test file uses a fixed shared log folder name; each removes only what it created.
- [ ] `node --test tools/ci/land.test.ts tools/ci/merge-ticket.test.ts` passes 10 times in a row (stop at the first failure).
- [ ] `corepack pnpm gate` passes.
