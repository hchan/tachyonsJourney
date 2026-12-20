---
id: T-1677
title: Bring RELEASE-CHECKLIST up to date with today's code, plus a guard test
kind: docs
status: ready
chapter: none
parent: T-0090
priority: high
size: S
model: sonnet
depends: []
files: [docs/RELEASE-CHECKLIST.md, tools/ci/release-checklist-doc.test.ts]
---
## Goal
docs/RELEASE-CHECKLIST.md says "nothing below is done". In fact the code has done blockers 5 (T-0091), 8 (T-0044), 9 (T-0059) and 10 (T-0097), and the nice-to-haves T-0094, T-0098 and T-0056. Also already in the code: the favicon (an inline SVG in index.html), lazy mini-games (src/game/scenes/lazyScenes.ts), the BigBang missing-asset guard (T-0325) and `chunkSizeWarningLimit`.

Changes to the doc:
- Rewrite the status line, "What exists today" and the ranked tables to match the code. Check each item in the code; don't take the planner's word for it.
- Blocker 7 names only T-0060; T-0096 was dropped.
- Release step 2 adds `release-todo.ts`, which pages.yml runs.
- Step 4 no longer mentions a real iPhone; phone play was cancelled 2026-12-17.

Owner items (blockers 4 and 11) stay open. T-0099 (blocked) also reads this doc but is not being built.

## Acceptance
- Fails first: tools/ci/release-checklist-doc.test.ts (node --test) reads every T-NNNN in the ranked tables. If that ticket's file in tickets/done/ says done or dropped, the row must say so. Today the test fails on T-0091, T-0044, T-0059, T-0097, T-0094 and T-0098.
- `corepack pnpm test` (Vitest, then node --test on tools/ci/*.test.ts), typecheck and lint pass. docs-reviewer afterwards.
