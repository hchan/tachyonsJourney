---
id: T-0090
title: Epic: first playable public web build
kind: epic
status: draft
chapter: all
parent: none
size: S
model: opus
depends: []
files: []
---
## Goal
Group the work between the current repo and a public build on GitHub Pages under
`/tachyonsJourney/`. The ranked list, owner decisions and release steps live in
[docs/RELEASE-CHECKLIST.md](../docs/RELEASE-CHECKLIST.md).

Children: T-0091 (release asset gate), T-0092 (drop or replace unlicensed assets),
T-0093 (browser smoke test), T-0094 (bundle size), T-0095 (licence paperwork),
T-0096 (two-canvas browser verification), T-0097 (privacy note and page meta),
T-0098 (friendly fatal-error screen), T-0099 (release candidate dry run).
Existing tickets that also block: T-0044 (a11y and flashes), T-0059 (credits screen),
T-0060 (planet behind Title). Nice to have: T-0045, T-0056 (browser matrix).

## Acceptance
- [ ] Every child ticket is `done` or `dropped`, and T-0099 records an owner "go".

## Notes / DO NOT
- Serial order on shared files: `public/assets/LICENSES.md` T-0092 then T-0095 (T-0059 after
  both); `package.json` and `pnpm-lock.yaml` T-0093 then T-0094; `src/main.ts` T-0096 then
  T-0098; `tests/e2e/playwright.config.ts` T-0093 then T-0096.
- T-0094 takes over the size half of T-0056: the main session should drop
  `tools/ci/size-check.ts` from T-0056's `files:` before either is dispatched.
