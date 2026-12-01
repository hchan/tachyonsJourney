---
id: T-0232
title: Run tools/qa tests in the test script
kind: ci
status: ready
chapter: none
parent: T-0221
size: S
model: sonnet
depends: [T-0221]
files: [package.json]
---
## Goal
`test` only runs `node --test "tools/ci/*.test.ts"`, so `tools/qa/cdp.test.ts` is not in the gate. Widen the glob to `"tools/{ci,qa}/*.test.ts"` (or add the second path).

## Acceptance
- [ ] `corepack pnpm test` runs tools/qa/cdp.test.ts.
