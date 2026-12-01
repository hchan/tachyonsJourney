# tickets/

One markdown file per unit of work, all in this one folder: code, cleanup, gates, tests, CI, process, docs, art and ideas. The status lives in the front matter, not in a subfolder.

## Naming

`T-NNNN-<kebab-slug>.md`: four-digit id, never reused. Only the main session hands out ids, at merge. Builders file follow-ups as `T-new-<slug>.md` with `id: T-new`.

## Front matter

    ---
    id: T-0001
    title: Short imperative title
    kind: epic | feature | task | bug | spike | content | docs | process | ci | art | idea
    status: draft | ready | in-progress | review | done | blocked | dropped
    chapter: ch01 .. ch12 | all | none
    parent: T-NNNN | none
    size: S | M | L
    model: haiku | sonnet | opus
    depends: [T-NNNN]
    files: [paths the ticket may touch]
    ---

- `size`: S = 3 files or fewer; M = 4-8 files; L = more than 8 files, which must be split before building.
- `files` lists every file the ticket may touch. Name a shared file (see CLAUDE.md) only if the ticket truly needs it. `files` is required on `ready` tickets and optional on `draft` and `idea` ones.
- An `epic` only groups child tickets (they point to it with `parent:`).
- `chapter` links a ticket to a chapter id from the registry; `all` and `none` are allowed.

## Status flow

`draft` -> `ready` (scoped, files listed) -> `in-progress` (a builder has it) -> `review` -> `done` (merged to local master and `check:post-merge` green). Any status can go to `blocked` (say why in the body) or `dropped`. Only the main session sets `ready` and `done`.

## Template

    ---
    (front matter above)
    ---
    ## Goal
    ## Acceptance
    - [ ] a test that fails without the change, or a command with an observable result
    ## Notes / DO NOT
