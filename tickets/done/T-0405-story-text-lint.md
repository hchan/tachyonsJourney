---
id: T-0405
title: Story text lint test (replaces T-0145)
kind: test
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [src/story/story-text-lint.test.ts, tickets/done/T-0145-story-text-lint-test.md]
---

## Goal

Do what `tickets/done/T-0145-story-text-lint-test.md` describes (read its Goal; its rules stand). Its "known violations" list is stale: T-0143, T-0144, T-0388 and T-0395 changed the wording since. Work out `KNOWN_VIOLATIONS` again from today's data.

This ticket explicitly allows one edit to `tickets/done/T-0145-story-text-lint-test.md`: set `status: dropped` and add a line "Superseded by T-0405 (2026-12-01)." Nothing else in that file.

Test only: no story data edits. Imports `CHAPTERS` and `ENDINGS` only. Do NOT run Prettier outside these files.

## Acceptance

- `corepack pnpm exec vitest run src/story/story-text-lint.test.ts` green.
- Adding "cozy" to a line turns it red; a stale allowlist key turns it red (check by hand, then undo).
- List each remaining known violation in the report, so the main session can file story fixes.
- `corepack pnpm gate` exits 0.
