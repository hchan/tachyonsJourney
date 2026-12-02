---
id: T-0831
title: Close tickets that are already met or replaced
kind: process
status: ready
chapter: none
parent: none
priority: low
size: M
model: sonnet
depends: []
files: [tickets/T-0040*, tickets/T-0087*, tickets/T-0174*, tickets/T-0175*, tickets/T-0497*, tickets/T-0634*, tickets/T-0753*, tickets/T-0782*]
---
## Goal
Main-session housekeeping (this ticket explicitly allows editing these tickets' status):
- T-0497, T-0634, T-0782: `KNOWN_FAILURES`, `KNOWN_GAPS` and `UNDOCUMENTED` are empty -> `status: done`, with a one-line note citing the check.
- T-0753: entry chunk 29.54 kB gzip under the 31.26 kB budget -> done.
- T-0174, T-0175: depend on dropped T-0173 -> `status: dropped`, note why.
- T-0087: replaced by T-0814 -> dropped. T-0040: ch10 topic decided (redshift and the expanding universe, Ingrid as guide, owner delegated 2026-12-01) -> `parent: T-0812`, status done, note the decision.
Verify each claim (grep the constants, `corepack pnpm size` or the build output) before closing; leave a ticket alone if its claim is false and say so.
## Acceptance
- [ ] `corepack pnpm tickets:lint` exits 0. `corepack pnpm gate` exits 0.
