---
id: T-0439
title: Ticket priority field, sorted by tickets:ready
kind: ci
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [tickets/README.md, tools/ci/ticketfiles.ts, tools/ci/ticketfiles.test.ts, tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---

## Goal

The owner (2026-12-01) wants big asks broken into tickets and sub-tickets with a priority. `parent:` and `kind: epic` exist already; priority does not.

1. `tickets/README.md`: add an optional `priority: high | normal | low` field (default `normal`) to the schema, with one line on its meaning: owner-flagged wants are `high`; builders never change it.
2. `ticketfiles.ts`: `parseTicket` returns `priority` (default `normal`).
3. `tickets.ts`: `tickets:ready` lists high first, then normal, then low (ties by id), and shows the priority in its output; the lint reports an unknown priority value with the ticket id.
4. Tests for parsing (present, absent, invalid) and ordering.

Do not edit any other ticket file. Do NOT run Prettier outside these files. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
