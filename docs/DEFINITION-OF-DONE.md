# Definition of done

Scope: the checklist a ticket must pass before main-session sets it to `done`. Source: [CLAUDE.md](../CLAUDE.md) and [tickets/README.md](../tickets/README.md). Status: in use today.

A ticket is `done` only when it is merged to local `master` and the post-merge check is green. Every list below adds to the Common list.

## Common

- [ ] Only files in the ticket's `files:` changed; no shared file the ticket does not name.
- [ ] Every Acceptance item is met.
- [ ] One local commit `T-NNNN: <summary>` in the worktree, made last (edit, gate, commit); nothing pushed or tagged; no `git stash` used.
- [ ] The builder did not edit ticket status or CHANGELOG and did not merge master into its branch.
- [ ] Ticket status updated through the flow in [TICKETS.md](TICKETS.md); follow-ups filed as `T-new-<slug>.md`.
- [ ] Changelog line: the commit body has a `Changelog:` line.
- [ ] No host, IP, user, key or token strings anywhere (`tools/ci/pc-secrets.ts` checks this; `corepack pnpm scan` runs it in the gate).

## Code

- [ ] A test that fails without the change; the report's fails-first is `yes`, `new-module (assertion: ...)` or `no`.
- [ ] `corepack pnpm check:post-merge` green; `corepack pnpm gate` green if a risky path changed.
- [ ] Boundaries respected (`src/core` and `src/story` pure); no lint or depcruise rule weakened.
- [ ] Teardown: listeners, timers, tweens and DOM nodes removed on `shutdown`.
- [ ] Motion uses time or tweens, not per-frame increments.
- [ ] Accessibility row: readable text is DOM text; `prefers-reduced-motion` respected; flashes at most 3 per second.
- [ ] `code-reviewer` clean of Blockers and Majors.

## Story text

- [ ] Text and facts live in data under `src/story`, not in scene code.
- [ ] Science row: every fact has a tag (`established`, `best-idea`, `what-if`); `science-fact-checker` clean.
- [ ] `dialogue-tone-editor` clean: reading level for ages 9 to 13.
- [ ] Chapter 10 ("The Runaway Galaxies") was a draft (T-0040) until the owner approved its story (2026-12-17); all 12 chapters are now approved.

## Mini-game

- [ ] Reports through the shared mini-game contract, never by calling the Director.
- [ ] No game over: retry, hint or skip is offered after a failure.
- [ ] Disposal: leaving the chapter returns `renderer.info.memory` to its earlier value; a test asserts it; `three-disposal-reviewer` clean.
- [ ] Accessibility row: keyboard or pointer operable, DOM text, reduced-motion path.
- [ ] Science row: the fact it teaches is tagged and checked.

## Art

- [ ] Licence row: a row in `public/assets/LICENSES.md` (source, author, licence, URL or "made in repo by <tool>"); no row, no merge.
- [ ] Files under `public/assets/` only; the UNKNOWN-licence music track and Stoney Billy font are not newly relied on.
- [ ] Accessibility row: no large saturated red flashes; alt or DOM text for meaning.
- [ ] No generation host, key or token in the repo (`tools/ci/pc-secrets.ts`).

## Docs

- [ ] Describes only what exists; planned items marked `(planned)`; every path and command checked with `ls`.
- [ ] Links resolve; no contradiction with CLAUDE.md.
- [ ] Science row: any science statement carries its tag.
- [ ] Licence row: any asset or third-party text mentioned is in `LICENSES.md`.
- [ ] Index line (`Index:`) in the commit body for `docs/README.md`.
- [ ] `docs-reviewer` clean.
