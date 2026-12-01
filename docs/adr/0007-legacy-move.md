# ADR 0007: Move the libGDX prototype to legacy/

Status: Accepted (owner, 2026-11-30)

## Context

The repository root held a libGDX/Java project (core, desktop, html, android, ios modules) that is
the prototype of the game (README.md describes the story it implements). The new
stack is Phaser and TypeScript (ADR 0001), and the old Gradle 2.2 build cannot run on
JDK 21. The old code is still the only record of the original mini-games, assets and
behaviour, so it should stay readable. Decided in planning on 2026-11-30.

## Decision

- The libGDX tree was moved into `legacy/` in commit 9346fa8. That commit is a pure
  rename, so `git log --follow` and blame still work.
- The state before the new work is tagged `legacy-libgdx-1.0`. The tag is local only
  until the owner asks to push it.
- `legacy/` is reference only: never edit, build or "fix" it. Notes live in
  `legacy/BUILDING.md`.
- New code goes in the repository root layout (`src/` and so on), never in `legacy/`.

## Rejected alternatives

- Delete it and keep only the tag: the code could not be grepped or compared side by
  side while porting; every lookup would need a checkout.
- A separate repository: splits history, and loses the easy `git log --follow` and the
  one-place search.
- Port in place: mixes two toolchains in one tree, and the old build cannot run to
  verify behaviour anyway.

## Consequences

- The root is clean for the new toolchain; the old tree sits under one folder that
  tools can ignore (lint, search, coverage exclude it).
- Repository size stays larger than a clean start.
- The tag is not on any remote yet; losing the local clone would lose the tag, but not
  the commit history it points into once branches are pushed.
- Legacy behaviour questions are answered by reading `legacy/`, then recorded in the
  planned legacy notes (planned).
