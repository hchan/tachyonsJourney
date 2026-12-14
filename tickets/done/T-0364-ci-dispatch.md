---
id: T-0364
title: "ci:dispatch sets up a builder worktree and its ticket in one call"
kind: process
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [tools/ci/dispatch.ts, tools/ci/dispatch.test.ts, package.json, CLAUDE.md, tickets/done/T-0364-ci-dispatch.md]
---
## Goal
Today the main session sets up each ticket by hand, in 3-4 steps:
- `git worktree add -q .claude/worktrees/<slug> -b <branch> master`;
- `ln -sf <main>/node_modules <wt>/node_modules`;
- copy the ticket into `<wt>/tickets/`;
- `git add tickets`, `node tools/ci/pc-secrets.ts`, `git commit -m "T-NNNN: ticket"`.

Add `corepack pnpm ci:dispatch <ticket-file>...` (tools/ci/dispatch.ts) that does this for each ticket file:
- **Input:** the ticket file can live anywhere, for example a draft in ~/.scratch/tickets/.
- **Derived values:** the id comes from its front matter, slug `tNNNN`, branch `t-NNNN`.
- **Refusals:** an existing worktree, an existing branch, an id already used in `git log --all` (the CLAUDE.md id rule; allow it only with `--reuse-id` for an id that is reserved but unused), master not clean, or a cwd other than the main checkout.
- **Order:** it runs pc-secrets before committing, and stops with no commit on a hit.
- **Output:** one line per ticket: `<id> ready in .claude/worktrees/<slug>`.
- **Cleanup:** on failure, it removes the half-made worktree and branch for that ticket only.

Add a `ci:dispatch` script to package.json and one line under Commands in CLAUDE.md.

## Acceptance
- [ ] Tests (fail first) in a temp repo under ~/.scratch:
  - the happy path makes the worktree, the symlink and one commit;
  - each refusal case is covered;
  - a pc-secrets hit leaves no worktree or branch.
- [ ] `corepack pnpm gate` passes.
