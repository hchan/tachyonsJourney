---
id: T-1699
title: Refresh stale art and migration docs
kind: docs
status: ready
chapter: none
parent: none
priority: low
size: XS
model: sonnet
depends: [T-1698]
files: [docs/art/ASSET-LIST.md, docs/legacy/MIGRATION.md, docs/adr/0008-tickets-and-optimistic-ci.md]
---
## Goal
Bring three docs in line with the code:
- `docs/art/ASSET-LIST.md` line 3 and the prop rows: list every id in `PROP_LOOKS` (`src/three/assets/propLooks.ts`) and every cast id (`src/three/cast/castLooks.ts`) as procedural stand-ins, with final art `(planned)`.
- `docs/legacy/MIGRATION.md` lines 1, 10, 18, 21, 26 and 30: say what is now ported (check the code) and mark the rest `(planned)`.
- `docs/adr/0008-tickets-and-optimistic-ci.md` line 44: describe the current landing path (`ci:land`, then `ci:prune --apply`).

## Acceptance
- [ ] Every path and command named exists (docs-reviewer clean).
- [ ] `corepack pnpm test` passes.

## Notes / DO NOT
- Docs describe only what exists. No host details.
