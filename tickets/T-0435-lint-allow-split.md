---
id: T-0435
title: Split the story-lint allowlist into per-chapter-group files
kind: task
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/story/story-text-lint.test.ts, src/story/lint-allow/ch01.ts, src/story/lint-allow/ch02-04.ts, src/story/lint-allow/ch06-09.ts, src/story/lint-allow/ch11-12.ts]
---

## Goal

So chapter tickets don't all edit one test file: move the 24 known keys into four files that the test merges. Stale-key and unknown-key checks stay. Acceptance: same 24 keys, test passes. (Not fail-first: pure refactor.)

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- New tests fail first, then pass. Gate exits 0.
