---
id: T-0278
title: Ticket-file library for the CI tools
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/ci/ticketfiles.ts, tools/ci/ticketfiles.test.ts]
---
## Goal
Process plan (Opus, 2026-11-30). Pure helpers shared by merge.ts --ticket (T-0190), land.ts (T-0279) and the tickets reporter (T-0280): parse a ticket's front matter (inline arrays, globs in `files:`), set `status:` in place, find the next free id, rename `tickets/T-new-*.md` to a real id (rewriting `id:`), format a CHANGELOG line, and test whether two `files:` glob lists overlap. Node strip-only TS: no enums, no parameter properties.

## Acceptance
- [ ] `node --test tools/ci/ticketfiles.test.ts` covers parse, status edit, next id after the highest existing id, T-new rename and glob overlap.
- [ ] `corepack pnpm gate` exits 0.
