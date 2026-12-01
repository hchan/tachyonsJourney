---
id: T-0280
title: tickets ready and lint reporter
kind: ci
status: review
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0278]
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---
## Goal
Process plan (Opus, 2026-11-30). `node tools/ci/tickets.ts ready [--max 20]` lists `ready` tickets whose depends are all `done`, whose `files:` do not overlap in-progress/review tickets or unmerged worktree diffs, greedily packed into a file-disjoint set with at most one writer per shared file (CLAUDE.md list). `lint` reports ready tickets without `files:`, unknown depends, cycles, duplicate ids, leftover T-new files, and drafts whose only blockers are done. One line per ticket.

## Acceptance
- [ ] Fixture tests for ready packing, shared-file exclusivity and each lint rule.
- [ ] On the real repo it exits 0 and prints at most one line per ticket.
- [ ] `corepack pnpm gate` exits 0.
