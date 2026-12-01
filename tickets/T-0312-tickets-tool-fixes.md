---
id: T-0312
title: tickets.ts ready skips dispatched tickets; directory globs overlap
kind: ci
status: ready
chapter: none
parent: T-0280
size: S
model: sonnet
depends: []
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts, tools/ci/ticketfiles.ts, tools/ci/ticketfiles.test.ts]
---
## Goal
Fix the minor findings from the code review of T-0278 and T-0280.

## Acceptance
- [ ] `readyPack` treats a ticket as busy when a worktree exists for branch t-NNNN.
- [ ] A `files:` entry ending in `/` overlaps every file under that directory. `{a,b}` brace globs are rejected with a lint message.
- [ ] The CLI entry check uses `import.meta.main`.
- [ ] Tests cover each of these, and each test fails without the change.
- [ ] gate green.
