---
id: T-0743
title: BUNDLE-SIZE.md matches size-check budgets
kind: docs
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/BUNDLE-SIZE.md, tools/ci/bundle-doc.test.ts]
---
## Goal
The doc lists a 42.12 kB entry budget; `BUDGETS` in tools/ci/size-check.ts uses entry 29.77 kB + 5% and story 18.09 kB + 5%. Update the budget table; mark old measurements as history.
## Acceptance
- [ ] `node --test` test (fails first): every `BUDGETS` kind and value (2 dp) appears in the doc.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit `size-check.ts`.
