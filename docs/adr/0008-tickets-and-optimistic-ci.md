# ADR 0008: Ticket files with status in front matter, and optimistic CI

Status: Accepted (owner, 2026-11-30)

## Context

Tachyon's Journey has a sole developer, working with Claude agents in parallel
worktrees. The owner's reason for this ADR is velocity: process must not slow down a
one-person project. Planning on 2026-11-30 compared how to track work and when to run
the full checks. The sibling project `~/tamingTheElements` uses foldered `ideas/`; we
looked at it and chose something simpler here. Evidence: `tickets/` and CLAUDE.md in
this repository, planning on 2026-11-30.

## Decision

- Tickets are files in `tickets/`. Status is in the front matter (for example
  `ready`) and stays the source of truth. Amendment (2026-12-14, T-1014): so
  that `ls tickets/` shows the open ones, finished tickets (`done` or `dropped`) live
  in `tickets/done/`. Landing moves a file once, at the step where it sets `done`
  (a `dropped` ticket is moved by hand); open tickets never move between folders, so
  the churn this ADR rejected below does not return.
- CI is optimistic: merge first, gate later. A ticket branch is merged locally after
  the cheap post-merge check; the full gate (lint, typecheck, depcruise, tests, build)
  runs on the merged result.
- Only a green master is pushed. The full gate must pass before any push.
- The owner asks for every push; agents never push, tag or merge on their own
  initiative beyond what the ticket says.

## Rejected alternatives

- Foldered `ideas/` like `~/tamingTheElements`: moving files between folders on every
  status change creates noisy diffs and broken references. (`done/` is a one-time
  move at landing, not a move on every status change.)
- GitHub Issues: needs network and a UI round trip, is not visible to agents working in
  a worktree, and is not versioned with the code.
- Gating before every merge: full-gate cost on every small branch slows a sole
  developer for little safety, since master is what gets pushed.

## Consequences

- Master can be briefly red locally; it is fixed before anything is pushed.
- Ticket history is in git, next to the code it changed.
- A bad merge is caught by the gate, not by a reviewer, so the gate must stay
  trustworthy and fast. Today the landing path is `corepack pnpm ci:land <slug>...`
  (merge each builder worktree into master, one `check:post-merge`, bisect and revert
  a bad merge), then `corepack pnpm ci:prune --apply` to remove merged worktrees; see
  [../OPTIMISTIC-CI.md](../OPTIMISTIC-CI.md).
- If a second developer joins, this ADR should be revisited.
