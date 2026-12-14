---
id: T-1014
title: Split tickets/ into open tickets and tickets/done/
kind: process
chapter: none
parent: none
status: ready
priority: high
size: L
model: sonnet
depends: []
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts, tools/ci/dispatch.ts, tools/ci/dispatch.test.ts, tools/ci/land.ts, tools/ci/land.test.ts, tools/ci/merge.ts, tools/ci/merge-ticket.test.ts, tools/ci/docs-links.test.ts, tools/ci/docs-planned.ts, tools/ci/docs-planned.test.ts, tickets/README.md, docs/TICKETS.md, docs/DISPATCH.md, docs/OPTIMISTIC-CI.md, docs/REPO-MAP.md, docs/adr/0008-tickets-and-optimistic-ci.md, .claude/agents/builder.md, .claude/agents/small-planner.md, CLAUDE.md, package.json]
---
## Goal
Owner request (2026-12-14): 722 of 767 tickets are done, so `ls tickets/` hides the open ones. Layout after this ticket:
- `tickets/` holds open tickets (draft, ready, blocked, review) and `T-new-*` follow-ups, plus README.md.
- `tickets/done/` holds every ticket with status `done` or `dropped`.
- `status:` in the frontmatter stays the source of truth. There is NO `inprogress/` folder: in progress is the builder worktree.
Work:
1. Tooling (`tickets.ts`, `dispatch.ts`, `land.ts`, `merge.ts`, id allocation): read both folders; id allocation must scan `tickets/` AND `tickets/done/` (and `git log --all` as before) so ids never clash. When landing sets a ticket to done or dropped it also `git mv`s the file into `tickets/done/` in the same step. `merge.ts --ticket` and the reverted-ticket refusal (exit 6) must still find the ticket in either folder. `tickets:lint` reports a done/dropped ticket left in `tickets/`, and an open ticket in `done/`.
2. One-off move: `git mv` every existing done/dropped ticket into `tickets/done/` (use a small script in `~/.scratch/`, not committed). Open tickets, README.md and `T-new-*` stay.
3. Links: rewrite every relative link, in docs, CLAUDE.md, CHANGELOG.md, agents and other tickets, that points at a moved ticket (`tickets/T-NNNN-...md` becomes `tickets/done/T-NNNN-...md`; links from inside `tickets/` and `tickets/done/` need `../`/`./` fixes). `tools/ci/docs-links.test.ts` must pass without weakening.
4. Docs: update tickets/README.md, docs/TICKETS.md, docs/DISPATCH.md, docs/OPTIMISTIC-CI.md, docs/REPO-MAP.md, ADR 0008 and CLAUDE.md to describe the new layout (describe only what exists). Keep CLAUDE.md edits to the minimum lines that mention the layout.
## Acceptance
- [ ] Every done/dropped ticket is under `tickets/done/`; `ls tickets/` shows only open tickets, `T-new-*` and README.md.
- [ ] A test fails first for: id allocation sees done tickets; land moves a finished ticket to done/; merge finds a ticket in done/.
- [ ] `corepack pnpm tickets:lint` and `tickets:ready` still work and report nothing new.
- [ ] No broken links (docs-links test green); `git grep -n "tickets/T-"` shows no link to a moved file at its old path.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Shared files (CLAUDE.md, tickets/README.md, package.json only if a script path changes) are edited only by this builder; no other agent may run while this is in flight. Builders never edit ticket status; this ticket changes how LANDING does it. A reviewer (code-reviewer, docs-reviewer) runs before landing.
