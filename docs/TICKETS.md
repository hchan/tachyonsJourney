# Tickets

Scope: how work is tracked in `tickets/`. Source: [tickets/README.md](../tickets/README.md), which owns the schema; this page summarises it and adds the working rules. Status: in use today.

## Where tickets live

All work is a file named `T-NNNN-<kebab-slug>.md`. Open tickets (`draft`, `ready`, `in-progress`, `blocked`, `review`) and `T-new-*` follow-ups sit in `tickets/`; tickets with status `done` or `dropped` sit in `tickets/done/`. There is no folder for in-progress work (that is the builder's worktree), and `status:` in the front matter stays the source of truth. Ids are four digits and never reused: allocation scans both folders and `git log --all`. Landing moves a ticket it sets `done`; a ticket set to `dropped` is moved into `tickets/done/` by hand (no tool does it). Link to a finished ticket as `tickets/done/T-NNNN-<slug>.md`.

Covers: code, cleanup, gates, tests, CI, process, docs, art and ideas. One ticket per builder.

## Front matter summary

| Field | Values |
|---|---|
| `id` | `T-NNNN`, or `T-new` for a follow-up |
| `title` | Short imperative |
| `kind` | epic, feature, task, bug, spike, content, docs, process, ci, art, idea |
| `status` | draft, ready, in-progress, review, done, blocked, dropped |
| `chapter` | ch01 to ch12, all, none |
| `parent` | `T-NNNN` or none (an `epic` only groups children) |
| `size` | S, M, L |
| `model` | haiku, sonnet, opus |
| `depends` | list of ticket ids |
| `files` | every path the ticket may touch; required on `ready` |

Body sections: Goal, Acceptance (each item a test that fails without the change, or a command with an observable result), Notes / DO NOT. Full details: [tickets/README.md](../tickets/README.md).

## Status flow

`draft` -> `ready` -> `in-progress` -> `review` -> `done`. Any status can go to `blocked` (say why in the body) or `dropped`.

| Transition | Who |
|---|---|
| `ready` | Main-session only, once scoped and `files` is listed |
| `in-progress` | The builder that takes it |
| `review` | The builder, after its commit |
| `done` | Set by landing (`merge.ts --ticket`) in the merge commit, never by a builder; confirmed by a green post-merge check |

## Sizes

| Size | Files | Rule |
|---|---|---|
| S | 3 or fewer | One Sonnet builder, short brief |
| M | 4 to 8 | Small-planner, then builder |
| L | More than 8 | Must be split before building; see [DISPATCH.md](DISPATCH.md) |

## Follow-ups

A builder never invents an id. Follow-up work is filed as `tickets/T-new-<slug>.md` with `id: T-new` (status `draft`), committed on the builder's branch and listed in the builder's report. Landing numbers it: `node tools/ci/merge.ts <branch> --ticket T-NNNN` renames each added `T-new-*.md` to the next free id and rewrites its `id:`. Builders do not set `done` or renumber anything by hand. The `files` list may name a shared file only if the ticket truly needs it.

## Landing a ticket

`node tools/ci/merge.ts <branch> --ticket T-NNNN` does the bookkeeping inside the one merge commit `Merge <what> (T-NNNN)`:

- sets the ticket's `status: done` and `git mv`s it into `tickets/done/` (a ticket already in `tickets/done/` is found there too);
- appends the CHANGELOG line (the branch's `Changelog:` commit-body line, else the ticket title);
- renumbers every `tickets/T-new-*.md` the branch added.

It refuses a ticket whose merge was reverted and not yet undone. Run `corepack pnpm check:post-merge` afterwards. `corepack pnpm ci:land` (`tools/ci/land.ts`) wraps these steps.

## Tools

| Tool | Use |
|---|---|
| `corepack pnpm tickets:ready` (`node tools/ci/tickets.ts ready [--max 20]`) | Lists ready tickets whose `depends` are done and whose `files` do not overlap in-progress or review tickets or unmerged worktree diffs; packed file-disjoint, one writer per shared file. Read-only |
| `corepack pnpm tickets:lint` (`node tools/ci/tickets.ts lint`) | One line per problem ticket, including a `done` or `dropped` ticket left in `tickets/` and an open ticket in `tickets/done/`. Reads both folders. Read-only; exits 0 |
| `tools/ci/ticketfiles.ts` | Library used by the others: front-matter parsing, `setStatus`, `nextId`, `renameNew`, file-list overlap |
| `corepack pnpm ci:prune` (`node tools/ci/prune.ts [--apply]`) | Lists worktrees whose branch is merged and clean; `--apply` removes them (never forced) |

## Writing a good ticket

- The Goal fits in two sentences; the Acceptance can be checked by someone who did not write the code.
- `files` is complete: a builder may not touch anything else.
- Commands in Acceptance exist today, or are marked `(planned)`.
- `depends` names tickets that must be `done` first.

## Branch and commit link

Branch `t-NNNN`, commit subject `T-NNNN: <summary>`, merge subject `Merge <what> (T-NNNN)`. See [BRANCHING.md](BRANCHING.md).
