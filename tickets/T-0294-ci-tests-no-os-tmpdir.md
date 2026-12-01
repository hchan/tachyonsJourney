---
id: T-0294
title: CI tool tests stop using os.tmpdir
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/ci/art-provenance.test.ts, tools/ci/asset-licences.test.ts, tools/ci/size-check.test.ts]
---
## Goal
code-reviewer (2026-11-30): these tests use `os.tmpdir()` (/tmp on Linux), which the scratch rule bans. Use the same ~/.scratch pattern as no-network.test.ts, and clean up after.

## Acceptance
- [ ] `grep -n tmpdir tools/ci/*.test.ts` finds nothing.
- [ ] `corepack pnpm gate` exits 0.
