# Dispatch

Scope: how the main session hands tickets to agents and reviews the result. Source: owner rules of 2026-11-30 and [CLAUDE.md](../CLAUDE.md). Status: in use today; agent definitions are in `.claude/agents/`.

## Roles

| Role | Model | Does |
|---|---|---|
| Main-session | owner's session | Coordinates, merges, sets `ready`. Landing (`merge.ts --ticket`, via `land.ts`) hands out ids and sets `done`. Does not build |
| Planner | Opus | Plans large or risky work and splits it |
| Small-planner | Sonnet | Plans a medium ticket (`.claude/agents/small-planner.md`) |
| Builder | Sonnet | Implements one ticket in its worktree (`.claude/agents/builder.md`) |
| Exact-text editor | Haiku | Only edits where the exact new text is given |
| Reviewers | Sonnet | Read-only; see the table below |

## Limits

- One narrow task per agent: about 12 files and 20 tool calls.
- Never two agents on one shared file: `package.json`, `pnpm-lock.yaml`, `src/story/types.ts`, `src/story/chapters/index.ts`, `src/game/Director.ts`, `CLAUDE.md`, `tickets/README.md`, `public/assets/LICENSES.md`, and the tsconfig, vite and eslint configs.
- Builders never push, tag or merge.

## Sizing

| Work | Route |
|---|---|
| Small (S) | 5-line brief + Sonnet builder |
| Medium (M) | Sonnet small-planner, then builder |
| Large or risky | Opus plan, then split into S or M tickets |

Risky means: `src/core/save`, story types, the Director, settings, or more than 8 files.

## Brief template

    Ticket: T-NNNN (path to the ticket file)
    Goal: one or two sentences
    Worktree/branch: .claude/worktrees/<slug>, t-NNNN
    Own files: the ticket's files list
    Do not touch: shared files, legacy/, anything not listed
    Acceptance: the checks from the ticket, commands marked (planned) if absent
    Rules: no push/tag/merge; no git stash; one local commit "T-NNNN: <summary>" with a Changelog: line, made last after the gate; scratch in ~/.scratch/; no dependency changes
    Report: exactly 6 lines (see "Builder report")

The builder never edits ticket status or CHANGELOG and never merges master into its branch; landing does that. Anything needed outside the ticket's files: is a stop-and-report, not a wider scope. Open tickets live in `tickets/` and finished ones in `tickets/done/`. Follow-ups go in `tickets/T-new-<slug>.md` and are renumbered at landing.

## Builder report

Exactly 6 lines, in this order:

| Line | Content |
|---|---|
| sha | the commit sha |
| files | files changed |
| gate | each check with its exit code |
| fails-first | `yes`, `new-module (assertion: ...)` or `no` |
| deviations | `none`, or what differed; before and after text of every changed player-facing string |
| followups | `T-new-<slug>` files, or `none` |

## Re-landing a reverted ticket

Never merge master into the old branch and revert the revert: that once undid other tickets' work and reset their statuses. `merge.ts` refuses a reverted ticket id (exit 6). Instead:

1. File a new ticket (parent: the reverted one) and branch fresh from master.
2. Bring over only the old ticket's own files: `git checkout <good-sha> -- <files>`.
3. Gate and commit once, then land the new ticket as usual.

T-0320 did this for T-0039.

## Review

| Reviewer agent | When |
|---|---|
| `code-reviewer` | Always |
| `three-disposal-reviewer` | `src/three` and mini-game changes |
| `science-fact-checker` | Story changes |
| `dialogue-tone-editor` | Story changes |
| `docs-reviewer` | Docs, `tickets/`, `.claude/` text |

Fix only Blockers and Majors. At most 2 review rounds; after that main-session decides or files a follow-up.

## Report to the owner

| ticket | branch | merged | review verdict | follow-ups |
|---|---|---|---|---|
| T-NNNN | `t-NNNN` | yes/no (merge subject) | clean / fixed N Majors | `T-new-<slug>` or none |

## Flow

Main-session picks a `ready` ticket (`corepack pnpm tickets:ready`), sizes it, writes the brief, creates the worktree ([BRANCHING.md](BRANCHING.md)), dispatches the builder, dispatches reviewers, lands it with `corepack pnpm ci:land` and checks ([OPTIMISTIC-CI.md](OPTIMISTIC-CI.md)), cleans up merged worktrees with `corepack pnpm ci:prune`, then closes the ticket ([TICKETS.md](TICKETS.md)).
