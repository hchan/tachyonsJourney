# Dispatch

Scope: how the main session hands tickets to agents and reviews the result. Source: owner rules of 2026-11-30 and [CLAUDE.md](../CLAUDE.md). Status: in use today; agent definitions are in `.claude/agents/`.

## Roles

| Role | Model | Does |
|---|---|---|
| Main-session | owner's session | Coordinates, hands out ids, merges, sets `ready` and `done`. Does not build |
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
    Worktree/branch: .claude/worktrees/<slug>, t-NNNN-<slug>
    Own files: the ticket's files list
    Do not touch: shared files, legacy/, anything not listed
    Acceptance: the checks from the ticket, commands marked (planned) if absent
    Rules: no push/tag/merge; one local commit "T-NNNN: <summary>"; scratch in ~/.scratch/; no dependency changes
    Report: 15 lines or fewer: files changed, checks run and result, commit hash, follow-ups as T-new files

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
| T-NNNN | `t-NNNN-<slug>` | yes/no (merge subject) | clean / fixed N Majors | `T-new-<slug>` or none |

## Flow

Main-session picks a `ready` ticket, sizes it, writes the brief, creates the worktree ([BRANCHING.md](BRANCHING.md)), dispatches the builder, dispatches reviewers, merges and checks ([OPTIMISTIC-CI.md](OPTIMISTIC-CI.md)), then closes the ticket ([TICKETS.md](TICKETS.md)).
