# tickets/

One markdown file per unit of work: code, cleanup, gates, tests, CI, process, docs, art and ideas.

## Layout

- `tickets/` holds the open tickets (`draft`, `ready`, `blocked`, `review`, `in-progress`), the `T-new-*` follow-ups and this README.
- `tickets/done/` holds every ticket whose status is `done` or `dropped`.
- `status:` in the front matter stays the source of truth; the folder follows it. There is no folder for in-progress work: that is the builder's worktree.
- Landing (`merge.ts --ticket`) sets `done` and `git mv`s the file into `tickets/done/` inside the merge commit. Moving a `dropped` ticket into `tickets/done/` is done by hand: no tool does it. `tickets:lint` reports a `done` or `dropped` ticket left in `tickets/` and an open ticket in `tickets/done/`.
- Id allocation counts both folders (and `git log --all`), so an id is never reused.
- Links to a finished ticket use `tickets/done/T-NNNN-<slug>.md`.

## Naming

`T-NNNN-<kebab-slug>.md`: four-digit id, never reused. Only landing hands out ids: `node tools/ci/merge.ts <branch> --ticket T-NNNN` renumbers every `T-new-*.md` the branch adds. Builders file follow-ups as `T-new-<slug>.md` with `id: T-new` and never pick a number.

## Front matter

    ---
    id: T-0001
    title: Short imperative title
    kind: epic | feature | task | bug | spike | content | docs | process | ci | art | idea
    status: draft | ready | in-progress | review | done | blocked | dropped
    chapter: ch01 .. ch12 | all | none
    parent: T-NNNN | none
    priority: high | normal | low
    size: S | M | L
    model: haiku | sonnet | opus
    depends: [T-NNNN]
    files: [paths the ticket may touch]
    ---

- `size`: S = 3 files or fewer; M = 4-8 files; L = more than 8 files, which must be split before building.
- `files` lists every file the ticket may touch. Name a shared file (see CLAUDE.md) only if the ticket truly needs it. `files` is required on `ready` tickets and optional on `draft` and `idea` ones.
- `priority` is optional and defaults to `normal`. Owner-flagged wants are `high`; builders never change it. `tickets:ready` lists high first, then normal, then low (ties by id).
- An `epic` only groups child tickets (they point to it with `parent:`).
- `chapter` links a ticket to a chapter id from the registry; `all` and `none` are allowed.

## Status flow

`draft` -> `ready` (scoped, files listed) -> `in-progress` (a builder has it) -> `review` -> `done` (merged to local master and `check:post-merge` green). Any status can go to `blocked` (say why in the body) or `dropped`. Only the main session sets `ready`. Landing (`merge.ts --ticket`) sets `done` and moves the file to `tickets/done/` inside the merge commit; builders leave `done` alone, and the main session checks afterwards that `check:post-merge` is green, which `done` requires. `corepack pnpm ci:land` wraps the landing steps. `corepack pnpm tickets:ready` lists tickets ready to build, `corepack pnpm tickets:lint` reports malformed tickets, and `corepack pnpm ci:prune` lists merged worktrees to remove.

## Template

    ---
    (front matter above)
    ---
    ## Goal
    ## Acceptance
    - [ ] a test that fails without the change, or a command with an observable result
    ## Notes / DO NOT
