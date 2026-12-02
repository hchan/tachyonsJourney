---
id: T-0825
title: pnpm test runs the tools/qa/suites tests
kind: ci
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [package.json, docs/TESTING.md]
---
## Goal
The `test` script runs `node --test "tools/ci/*.test.ts" "tools/qa/*.test.ts"`, so `tools/qa/suites/playthrough.test.ts` is silently skipped. Add `"tools/qa/suites/*.test.ts"` and document it in TESTING.md.
## Acceptance
- [ ] `corepack pnpm test` output lists playthrough.test.ts (before the change it does not).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Shared file `package.json`: only the `test` line. No dependency changes. Do not edit playthrough.test.ts (T-0810 is editing it); if it fails, stop and report.
