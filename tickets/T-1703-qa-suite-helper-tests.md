---
id: T-1703
title: Unit tests for the QA perf and visual suite helpers
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: XS
model: sonnet
depends: []
files: [tools/qa/suites/perf.ts, tools/qa/suites/visual.ts, tools/qa/suites/perf.test.ts, tools/qa/suites/visual.test.ts, docs/TESTING.md]
---
## Goal
Re-files the useful part of T-1037 fresh from master. Test the pure helpers: `percentile` (perf.ts:69: empty input, p=0, p=100, interpolation), `summarise` (line 76), `seedHasProgress` (line 130) and `seedExpression` (visual.ts:67: valid chapter and step, unknown chapter). Only touch perf.ts and visual.ts if a helper must be exported or a bug the tests find needs a fix.

## Acceptance
- [ ] The tests run: check how `tools/qa/suites/*.test.ts` are collected (`package.json` test script, `vite.config.ts`). If they would be silently skipped, STOP and report rather than editing config.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- No browser runs, no network.
