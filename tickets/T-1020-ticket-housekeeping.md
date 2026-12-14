---
id: T-1020
title: Ticket housekeeping after the open/done split
kind: process
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tickets/T-1014-tickets-open-done-folders.md, tickets/T-1009-aria-keyshortcuts-exempt-games.md, tickets/T-1011-fossils-contract-free-list.md, tickets/done/T-0908-glossary-oldest-light.md]
---
## Goal
After T-1014 landed with the old tooling, `corepack pnpm tickets:lint` reports: T-1014 is done but still in tickets/; T-1009 (superseded by T-1010) and T-1011 (landed as T-1012) are stale drafts; T-0908 has unknown priority "medium".
- `git mv` T-1014 into tickets/done/ (status stays done).
- Set T-1009 and T-1011 to `status: dropped`, add a one-line "Superseded by T-1010" / "Landed as T-1012" under a Notes heading, and `git mv` both into tickets/done/ (dropped tickets move by hand).
- Change T-0908's priority to `normal` in tickets/done/T-0908-glossary-oldest-light.md.
## Acceptance
- [ ] `corepack pnpm tickets:lint` no longer reports those four files.
- [ ] `corepack pnpm gate` exits 0.
