---
id: T-1814
title: Empty the known-failure list in qa textmax
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1800, T-1804, T-1805, T-1806, T-1807, T-1808, T-1809, T-1810, T-1811]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, docs/TESTING.md, docs/UI-SCALE.md]
---
## Goal
Each large-text ticket fixed one game but left its line in `KNOWN` (`tools/qa/suites/textmax.ts`), so that those tickets could be built side by side. A line there hides every failure in its game. Its `T-new-*` names are also out of date.

- Remove every `KNOWN` entry whose ticket is done, the T-1800 one included.
- Run `corepack pnpm qa textmax --local`. If a game still fails, do not fix it here: keep a narrow entry for that one problem, under a new `T-new-*` ticket.
- Update the tests that rely on real entries, and the docs lines about the list.

## Acceptance
- `KNOWN` holds no entry for a done ticket and no catch-all `/./` problem.
- `qa textmax --local` exits 0.
- Gate green.
