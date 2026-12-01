---
id: T-0390
title: ci:dispatch accepts a ticket that is already committed in tickets/
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - tools/ci/dispatch.ts
  - tools/ci/dispatch.test.ts
---

## Goal

`ci:dispatch tickets/T-0092-....md` fails with "git commit failed". The ticket is already tracked, so copying it changes nothing and the `T-NNNN: ticket` commit is empty. The id check also refuses it, because the id is already in `git log --all`.

Allow dispatching a ticket file that is already committed on master:
- when the given file path is inside the repo's `tickets/` and tracked on master, skip the copy and the ticket commit;
- allow its id, but only if no branch `t-NNNN` or worktree exists;
- refuse it if its status is `done`.

Draft tickets from outside the repo keep today's behaviour.

## Acceptance

- New tests (node --test) cover three cases: a tracked ready ticket dispatches with no extra commit; a tracked done ticket is refused; an outside draft still gets its ticket commit.
- `corepack pnpm gate` exits 0. Do NOT run Prettier on other files.
