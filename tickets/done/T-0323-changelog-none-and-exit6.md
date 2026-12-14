---
id: T-0323
title: Skip "none" Changelog lines and explain the usual re-land path on exit 6
kind: ci
status: done
chapter: none
parent: T-0322
size: S
model: sonnet
depends: []
files: [tools/ci/merge.ts, tools/ci/merge-ticket.test.ts, CHANGELOG.md, .claude/agents/builder.md, tickets/done/T-0323-changelog-none-and-exit6.md]
---

## Goal

Landing wrote "- none (process notes only) (T-0322)" into CHANGELOG.md because a builder put `Changelog: none ...` in its commit. Landing should skip such a line, and the exit 6 message should name the usual re-land path.

## Acceptance

- [ ] A `Changelog:` value starting with "none" (any case) is skipped: an older Changelog line is used, else the ticket title.
- [ ] The exit 6 message mentions filing a new ticket and branching fresh from master with only the ticket's files.
- [ ] CHANGELOG.md line for T-0322 reads "CLAUDE.md and DISPATCH.md explain how to re-land a reverted ticket."
- [ ] builder.md says the `Changelog:` line is a real sentence, never "none".

## Notes / DO NOT

- Touch no other CHANGELOG.md line: landings append concurrently.
