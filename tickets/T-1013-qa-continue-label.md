---
id: T-1013
title: QA suites: match the Continue button by its new "Continue: Chapter N, ..." label
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/suites/playthrough.ts, tools/qa/suites/context-loss.ts]
---
## Goal
T-0930 made the Title Continue button read "Continue: Chapter N, <title>" when a save exists. `node tools/qa/run.ts play --local` now fails with "cycle 1: no Continue button" because playthrough.ts line ~171 clicks `'^Continue$'`, and context-loss.ts line ~122 does the same. Change both to match `'^Continue'` (bare "Continue" and the long label), checking `clickEl` in tools/qa/helpers.ts cannot hit another element whose text starts with Continue on the Title. Do not change game code.
## Acceptance
- [ ] `node tools/qa/run.ts play --local --out ~/.scratch/qa/t1013` gets past the Continue click (report the result; later failures are separate findings, do not fix them).
- [ ] `corepack pnpm gate` exits 0.
