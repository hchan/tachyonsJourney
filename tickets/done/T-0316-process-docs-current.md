---
id: T-0316
title: Bring process docs up to date with the CI tools
kind: docs
status: done
chapter: none
parent: T-0281
size: M
model: sonnet
depends: []
files: [tickets/done/T-0316-process-docs-current.md, tickets/README.md, docs/TICKETS.md, docs/DEFINITION-OF-DONE.md, docs/BRANCHING.md, docs/DISPATCH.md, .claude/agents/builder.md, docs/art/STYLE-BIBLE.md, docs/art/ASSET-LIST.md]
---
## Goal
Fix stale "(planned)" markers and wrong names in the process docs found by docs-reviewer: `land.ts`, `ci:land`, `ci:prune`, `tickets:ready`, `tickets:lint`, `check:post-merge`, `gate` and `pc-secrets.ts` all exist. Branches are `t-NNNN`, worktrees `.claude/worktrees/tNNNN`.
## Acceptance
- [ ] No "(planned)" remains for `land.ts`, the T-0282 scripts, `check:post-merge` or `gate` in the touched docs.
- [ ] `grep -rn "t-NNNN-<slug>" docs .claude/agents` finds nothing.
- [ ] DISPATCH Flow names `tickets:ready`, `ci:land`, `ci:prune`; DEFINITION-OF-DONE names `tools/ci/pc-secrets.ts`.
- [ ] `corepack pnpm gate` is green.
## Notes / DO NOT
Do not touch CLAUDE.md, docs/README.md or docs/story/MINIGAME-PLAN.md.
