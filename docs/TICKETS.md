# Tickets

Scope: how work is tracked in `tickets/`. Source: [tickets/README.md](../tickets/README.md), which owns the schema; this page summarises it and adds the working rules. Status: in use today.

## Where tickets live

All work is a file in the flat `tickets/` folder, named `T-NNNN-<kebab-slug>.md`. There are no subfolders: status lives in the front matter. Ids are four digits and never reused.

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
| `done` | Main-session only, after merge to local `master` and a green post-merge check |

## Sizes

| Size | Files | Rule |
|---|---|---|
| S | 3 or fewer | One Sonnet builder, short brief |
| M | 4 to 8 | Small-planner, then builder |
| L | More than 8 | Must be split before building; see [DISPATCH.md](DISPATCH.md) |

## Follow-ups

A builder never invents an id. Follow-up work is filed as `tickets/T-new-<slug>.md` with `id: T-new`, and listed in the builder's report. Main-session numbers it at merge, renames the file and sets its status. The `files` list may name a shared file only if the ticket truly needs it.

## Writing a good ticket

- The Goal fits in two sentences; the Acceptance can be checked by someone who did not write the code.
- `files` is complete: a builder may not touch anything else.
- Commands in Acceptance exist today, or are marked `(planned)`.
- `depends` names tickets that must be `done` first.

## Branch and commit link

Branch `t-NNNN-<slug>`, commit subject `T-NNNN: <summary>`, merge subject `Merge <what> (T-NNNN)`. See [BRANCHING.md](BRANCHING.md).
