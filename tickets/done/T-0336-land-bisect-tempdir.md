---
id: T-0336
title: "land.ts: unique bisect folder and git's error text"
kind: bug
status: done
chapter: none
parent: T-0335
size: S
model: sonnet
depends: [T-0335]
files: [tools/ci/land.ts, tools/ci/land.test.ts, tickets/done/T-0336-land-bisect-tempdir.md]
---
## Goal
After T-0335, the flaky land test now reports its real failure: `cannot bisect: git worktree add ~/.scratch/ci-test-logs/land-bisect-29946 failed (exit 128)`. It happened while several gates ran land.test.ts at once. `land.ts:95` names the bisect folder `land-bisect-<pid>` inside the shared log folder, and git's stderr is dropped, so the cause is hidden. Create the bisect folder with `mkdtemp` (under the log folder or `~/.scratch/ci`), never in /tmp, so every run gets a unique empty path. Pass `git worktree add` its own fresh path, remove the worktree and `git worktree prune` in a `finally`, and include git's stderr in the "cannot bisect" message. If the cause turns out to be something else (for example a stale worktree registration), fix that and say so in the report.

## Acceptance
- [ ] A test that pre-creates a folder named `land-bisect-<pid>` (or runs two landings in parallel on two temp repos sharing CI_LOG_DIR) still bisects correctly.
- [ ] The "cannot bisect" message includes git's stderr.
- [ ] All land tests pass; `corepack pnpm gate` passes.
